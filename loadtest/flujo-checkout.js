import http from "k6/http";
import { check, sleep } from "k6";
import { Rate } from "k6/metrics";

// Prueba de ESCRITURA: simula el checkout completo (sign-in anonimo -> perfil
// -> contacto -> pedido -> item -> formulario), replicando exactamente lo que
// hace generaSolicitud() en useCheckoutFunction.ts, pero por REST directo.
//
// A diferencia de flujo-cliente.js, esto SI crea datos reales en producción:
// filas de prueba en contacto/pedidos/items_pedido/formulario_torta y,
// en el escenario con imagen, un archivo real en Storage.
// Todo queda marcado con el prefijo K6-TEST para poder limpiarlo después.
//
// ESCENARIO controla qué se compra (uno por corrida, para poder comparar):
//   premium                 -> Torta Zoro (id 2), catálogo normal, sin imagen
//   personalizado_con_imagen-> "Crea tu torta" (id 11) + sube una imagen real
//   personalizado_sin_imagen-> "Crea tu torta" (id 11) sin imagen

const SUPABASE_URL = __ENV.SUPABASE_URL;
const ANON_KEY = __ENV.SUPABASE_ANON_KEY;
const PICO_VUS = Number(__ENV.PICO_VUS || 5);
const ESCENARIO = __ENV.ESCENARIO || "premium";

const tasaError = new Rate("errores_checkout");

// Se abre una sola vez al iniciar k6 (obligatorio: open() solo funciona en init context)
const imagenPrueba = open("../src/assets/imagenes/bg1.avif", "b");

export const options = {
  scenarios: {
    checkout: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "20s", target: Math.ceil(PICO_VUS / 2) },
        { duration: "40s", target: PICO_VUS },
        { duration: "40s", target: PICO_VUS },
        { duration: "20s", target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.05"],
    errores_checkout: ["rate<0.05"],
  },
};

const baseHeaders = { apikey: ANON_KEY, "Content-Type": "application/json" };

const PRODUCTOS = {
  premium: { id: 2, tamanos: [1, 2, 3], sabores: [1, 3], conImagen: false },
  personalizado_con_imagen: { id: 11, tamanos: [4, 5, 6], sabores: [1, 2, 3], conImagen: true },
  personalizado_sin_imagen: { id: 11, tamanos: [4, 5, 6], sabores: [1, 2, 3], conImagen: false },
};

function elegir(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function fechaEntregaFutura() {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return d.toISOString().slice(0, 10);
}

export default function () {
  const producto = PRODUCTOS[ESCENARIO];
  if (!producto) throw new Error(`ESCENARIO desconocido: ${ESCENARIO}`);

  // 1) Sign-in anónimo
  const rSignup = http.post(`${SUPABASE_URL}/auth/v1/signup`, "{}", {
    headers: baseHeaders,
    tags: { paso: "signin_anonimo" },
  });
  const okSignup = check(rSignup, { "signin 200": (r) => r.status === 200 });
  tasaError.add(!okSignup);
  if (!okSignup) return;

  const sesion = rSignup.json();
  const token = sesion.access_token;
  const userId = sesion.user && sesion.user.id;
  const headers = { ...baseHeaders, Authorization: `Bearer ${token}` };

  sleep(1);

  // 2) Asegurar perfil (mismo upsert que asegurarPerfil() en el frontend)
  const rPerfil = http.post(
    `${SUPABASE_URL}/rest/v1/profiles`,
    JSON.stringify({ id: userId }),
    {
      headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
      tags: { paso: "asegurar_perfil" },
    }
  );
  const okPerfil = check(rPerfil, { "perfil 201/200": (r) => r.status === 201 || r.status === 200 });
  tasaError.add(!okPerfil);
  if (!okPerfil) return;

  // 3) Contacto (marcado K6-TEST para poder limpiarlo después)
  const rContacto = http.post(
    `${SUPABASE_URL}/rest/v1/contacto`,
    JSON.stringify({
      nombre: "K6-TEST",
      apellido: "CargaAutomatizada",
      telefono: "+56900000000",
      correo: null,
      user_id: userId,
    }),
    { headers: { ...headers, Prefer: "return=representation" }, tags: { paso: "insertar_contacto" } }
  );
  const okContacto = check(rContacto, { "contacto 201": (r) => r.status === 201 });
  tasaError.add(!okContacto);
  if (!okContacto) return;
  const contactoId = rContacto.json()[0].id;

  sleep(1);

  // 4) Pedido
  const rPedido = http.post(
    `${SUPABASE_URL}/rest/v1/pedidos`,
    JSON.stringify({
      usuario_id: userId,
      fecha_solicitud: new Date().toISOString(),
      contacto_id: contactoId,
      metodo_envio: "Retiro en domicilio",
      hora_retiro: "12:00",
      fecha_entrega: fechaEntregaFutura(),
    }),
    { headers: { ...headers, Prefer: "return=representation" }, tags: { paso: "insertar_pedido" } }
  );
  const okPedido = check(rPedido, { "pedido 201": (r) => r.status === 201 });
  tasaError.add(!okPedido);
  if (!okPedido) return;
  const pedidoId = rPedido.json()[0].id;

  // 5) Item del pedido
  const rItem = http.post(
    `${SUPABASE_URL}/rest/v1/items_pedido`,
    JSON.stringify([{ pedido_id: pedidoId, producto_id: producto.id, subtotal: 0 }]),
    { headers: { ...headers, Prefer: "return=representation" }, tags: { paso: "insertar_item" } }
  );
  const okItem = check(rItem, { "item 201": (r) => r.status === 201 });
  tasaError.add(!okItem);
  if (!okItem) return;
  const itemId = rItem.json()[0].id;

  sleep(1);

  // 6) Imagen de referencia (solo en el escenario con imagen)
  let rutaImagen = null;
  if (producto.conImagen) {
    const nombreArchivo = `k6-test-${Date.now()}-${__VU}-${__ITER}.avif`;
    rutaImagen = `${userId}/${nombreArchivo}`;
    const rUpload = http.post(
      `${SUPABASE_URL}/storage/v1/object/referencia_torta_personalizada/${rutaImagen}`,
      imagenPrueba,
      { headers: { Authorization: `Bearer ${token}`, "Content-Type": "image/avif" }, tags: { paso: "subir_imagen" } }
    );
    const okUpload = check(rUpload, { "imagen 200": (r) => r.status === 200 });
    tasaError.add(!okUpload);
    if (!okUpload) rutaImagen = null;
  }

  // 7) Formulario (torta, en ambos escenarios de este script)
  const rFormulario = http.post(
    `${SUPABASE_URL}/rest/v1/formulario_torta`,
    JSON.stringify({
      item_pedido_id: itemId,
      tamano_id: elegir(producto.tamanos),
      sabor_id: elegir(producto.sabores),
      ruta_imagen_referencia: rutaImagen,
      detalle: "Pedido de prueba generado por k6 (K6-TEST) - ignorar",
      agregar_nombre_edad: false,
    }),
    { headers, tags: { paso: "insertar_formulario" } }
  );
  const okFormulario = check(rFormulario, { "formulario 201": (r) => r.status === 201 });
  tasaError.add(!okFormulario);

  // No se invoca la función de Telegram a propósito, para no generar
  // notificaciones reales por cada pedido de prueba.

  sleep(Math.random() * 2 + 1);
}
