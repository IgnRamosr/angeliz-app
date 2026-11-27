import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const SUPABASE_URL = __ENV.SUPABASE_URL;
const ANON_KEY = __ENV.SUPABASE_ANON_KEY;
const PICO_VUS = Number(__ENV.PICO_VUS || 50);
const CON_SIGNIN = __ENV.CON_SIGNIN === "1";
const CON_IMAGEN = __ENV.CON_IMAGEN === "1";

const tasaError = new Rate("errores_flujo");
const duracionInicio = new Trend("duracion_carga_inicio", true);

export const options = {
  stages: [
    { duration: "30s", target: Math.ceil(PICO_VUS / 5) },
    { duration: "1m", target: Math.ceil(PICO_VUS / 2) },
    { duration: "1m", target: PICO_VUS },
    { duration: "1m", target: PICO_VUS },
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.02"],
    http_req_duration: ["p(95)<1500"],
    errores_flujo: ["rate<0.02"],
  },
};

const baseHeaders = { apikey: ANON_KEY, "Content-Type": "application/json" };

function iniciarSesionAnonima() {
  const res = http.post(`${SUPABASE_URL}/auth/v1/signup`, "{}", {
    headers: baseHeaders,
    tags: { paso: "signin_anonimo" },
  });
  const ok = check(res, { "signin anonimo 200": (r) => r.status === 200 });
  tasaError.add(!ok);
  if (!ok) return null;
  const cuerpo = res.json();
  return { token: cuerpo.access_token, userId: cuerpo.user && cuerpo.user.id };
}

export default function () {
  let token = ANON_KEY;
  let userId = null;

  if (CON_SIGNIN) {
    const sesion = iniciarSesionAnonima();
    if (sesion) {
      token = sesion.token;
      userId = sesion.userId;
    }
  }

  const headers = { ...baseHeaders, Authorization: `Bearer ${token}` };
  const inicio = Date.now();

  // Carga del inicio: subcategorias + 1 consulta de productos por cada una (igual que la app)
  const rSub = http.get(
    `${SUPABASE_URL}/rest/v1/subcategorias?select=id,nombre,visible&order=nombre.asc`,
    { headers, tags: { paso: "subcategorias" } }
  );
  const okSub = check(rSub, { "subcategorias 200": (r) => r.status === 200 });
  tasaError.add(!okSub);

  let productoId = null;
  let urlImagen = null;
  if (okSub) {
    for (const s of rSub.json()) {
      const rProd = http.get(
        `${SUPABASE_URL}/rest/v1/productos?select=id,nombre,precio_base,imagenes_producto(url,es_principal)&subcategoria_id=eq.${s.id}&limit=12`,
        { headers, tags: { paso: "productos_por_subcategoria" } }
      );
      const okProd = check(rProd, { "productos 200": (r) => r.status === 200 });
      tasaError.add(!okProd);
      if (okProd && !productoId) {
        const lista = rProd.json();
        if (lista.length) {
          productoId = lista[0].id;
          const imgs = lista[0].imagenes_producto || [];
          urlImagen = imgs.length ? imgs[0].url : null;
        }
      }
    }
  }
  duracionInicio.add(Date.now() - inicio);

  if (CON_IMAGEN && urlImagen) {
    http.get(urlImagen, { tags: { paso: "imagen_catalogo" } });
  }

  sleep(Math.random() * 3 + 2);

  // Detalle de producto
  if (productoId) {
    const rDet = http.get(
      `${SUPABASE_URL}/rest/v1/productos?select=*,tipo_formulario,imagenes_producto(url,es_principal),tamano_producto(tamano_id:id,tamano),sabor_producto(sabor_id,sabores(nombre))&id=eq.${productoId}`,
      { headers, tags: { paso: "detalle_producto" } }
    );
    const okDet = check(rDet, { "detalle 200": (r) => r.status === 200 });
    tasaError.add(!okDet);
  }

  // last_seen_at (solo tiene efecto con usuario real; con anon key no afecta filas)
  if (userId) {
    http.patch(
      `${SUPABASE_URL}/rest/v1/profiles?id=eq.${userId}`,
      JSON.stringify({ last_seen_at: new Date().toISOString() }),
      { headers, tags: { paso: "last_seen" } }
    );
  }

  sleep(Math.random() * 3 + 2);
}
