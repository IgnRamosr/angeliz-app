// pages/AdminPedidoDetalle.tsx
import { useParams, Link } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  actualizarEstadoPedido,
  obtenerPedidoDetalleAdmin,
  eliminarItemPedido,
  modificarItemPedido,
  obtenerOpcionesEdicion,
  obtenerCatalogoProductos,
  agregarItemPedido,
  actualizarDatosPedido,
  type DatosPedidoEditable,
} from "../../hooks/useOrders";
import ModalEditarDatosPedido from "../../componentes/ModuloAdministracion/ModalEditarDatosPedido";
import { descargarPdfEntrega } from "../../utils/pdfEntrega";
import type { EstadoPedido } from "../../assets/types-interfaces/types";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  User,
  Phone,
  Calendar,
  Package,
  ShoppingBag,
  Cake,
  Users,
  Eye,
  AlbumIcon,
  Cookie,
  CheckCircle2,
  Truck,
  Mail,
  FileDown,
  Gift,
  Receipt,
  Pencil,
  Trash2,
  Plus,
  X,
} from "lucide-react";

import { NavidadCampos } from "../../componentes/ModuloCliente/FormularioNavidad";
import type { DatosNavidad } from "../../componentes/ModuloCliente/FormularioNavidad";
import type { SeleccionOpcion } from "../../assets/types-interfaces/interfaces";

const ESTADOS: EstadoPedido[] = [
  "En revisión",
  "Contactado",
  "Confirmado",
  "En camino",
  "Entregado",
  "Cancelado",
];

const ESTADO_ESTILOS: Record<EstadoPedido, string> = {
  "En revisión": "bg-amber-100 text-amber-800 border-amber-300",
  Contactado: "bg-blue-100 text-blue-800 border-blue-300",
  Confirmado: "bg-green-100 text-green-800 border-green-300",
  "En camino": "bg-indigo-100 text-indigo-800 border-indigo-300",
  Entregado: "bg-emerald-100 text-emerald-800 border-emerald-300",
  Cancelado: "bg-red-100 text-red-800 border-red-300",
};

import {
  buildWhatsAppHrefFromPedido,
  fmtFecha,
  openWhatsApp,
  normalizarSelecciones,
  fmtCLP,
  cantidadItem,
  precioUnitario,
  totalPedido,
} from "../../utils/whatsapp";
import { importarImagenReferenciaPorRuta } from "../../hooks/useUploadImageSupabase";
import { ymd } from "../../utils/fechas";
import { supabase } from "../../supabase/supabaseClient";
import { toast } from "react-toastify";

const ESTADOS_EDITABLES: EstadoPedido[] = [
  "En revisión",
  "Contactado",
  "Confirmado",
];

function BotonesItem({
  onEditar,
  onEliminar,
  disabledEliminar,
}: {
  onEditar: () => void;
  onEliminar: () => void;
  disabledEliminar: boolean;
}) {
  return (
    <div className="ml-auto flex items-center flex-shrink-0">
      <button
        type="button"
        onClick={onEditar}
        title="Editar ítem"
        className="p-2 rounded-lg text-gray-400 hover:text-[#6F2521] hover:bg-pink-50 transition-colors"
      >
        <Pencil className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={onEliminar}
        disabled={disabledEliminar}
        title={
          disabledEliminar
            ? "El pedido debe tener al menos un ítem"
            : "Quitar ítem"
        }
        className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-gray-400 disabled:hover:bg-transparent"
      >
        <Trash2 className="w-5 h-5" />
      </button>
    </div>
  );
}

function aSeleccionesOpcion(raw: unknown): SeleccionOpcion[] {
  let arr: any = raw;
  if (typeof raw === "string") {
    try {
      arr = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((s) => s && s.opcion_id != null)
    .map((s) => ({
      opcion_id: s.opcion_id,
      nombre: s.nombre ?? s.label ?? "",
      cantidad: Number(s.cantidad ?? 0),
    }));
}

function ModalEditarNavidad({
  item,
  enviando,
  onGuardar,
  onCerrar,
}: {
  item: any;
  enviando: boolean;
  onGuardar: (datos: DatosNavidad) => void;
  onCerrar: () => void;
}) {
  const iniciales = useMemo(
    () => aSeleccionesOpcion(item.selecciones_navidad),
    [item],
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={() => !enviando && onCerrar()}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <NavidadCampos
          productoId={item.producto_id}
          nombre={item.producto_nombre ?? ""}
          precio={precioUnitario(item) ?? 0}
          seleccionesIniciales={iniciales}
          titulo="Editar ítem"
          textoBoton="Guardar cambios"
          enviando={enviando}
          onSubmit={onGuardar}
          onCancelar={onCerrar}
          className="p-6 md:p-8 text-[#3b1a1f]"
        />
      </div>
    </div>
  );
}

type ProductoCatalogo = {
  id: number;
  nombre: string;
  tipo_formulario: string;
  precio_base: number | null;
};

function ModalAgregarProducto({
  enviando,
  onGuardarNavidad,
  onCerrar,
}: {
  enviando: boolean;
  onGuardarNavidad: (producto: ProductoCatalogo, datos: DatosNavidad) => void;
  onCerrar: () => void;
}) {
  const [catalogo, setCatalogo] = useState<ProductoCatalogo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [elegido, setElegido] = useState<ProductoCatalogo | null>(null);

  useEffect(() => {
    obtenerCatalogoProductos()
      .then(setCatalogo)
      .catch((e) => toast.error(e?.message ?? "No se pudo cargar el catálogo"))
      .finally(() => setCargando(false));
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={() => !enviando && onCerrar()}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {!elegido ? (
          <div className="p-6 md:p-8">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Agregar producto
            </h3>

            {cargando ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-[#6F2521]" />
              </div>
            ) : (
              <ul className="space-y-2">
                {catalogo.map((p) => {
                  const soportado = p.tipo_formulario === "navidad"; // por ahora
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        disabled={!soportado}
                        onClick={() => setElegido(p)}
                        className="w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 border-gray-200 text-left hover:border-[#6F2521] transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-gray-200"
                      >
                        <span className="font-medium text-gray-800">
                          {p.nombre}
                        </span>
                        <span className="text-xs text-gray-500">
                          {soportado ? p.tipo_formulario : "próximamente"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <button
              type="button"
              onClick={onCerrar}
              className="mt-5 w-full px-4 py-3 rounded-xl border-2 border-gray-200 font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <NavidadCampos
            productoId={elegido.id}
            nombre={elegido.nombre}
            precio={elegido.precio_base ?? 0}
            titulo={`Agregar: ${elegido.nombre}`}
            textoBoton="Agregar al pedido"
            textoEnviando="Agregando..."
            enviando={enviando}
            onSubmit={(datos) => onGuardarNavidad(elegido, datos)}
            onCancelar={() => setElegido(null)}
            className="p-6 md:p-8 text-[#3b1a1f]"
          />
        )}
      </div>
    </div>
  );
}

const fmtFechaEntrega = (iso?: string | null) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("T")[0].split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CL");
};

export default function AdminPedidoDetalle() {
  const { id } = useParams();
  const pedidoId = Number(id);

  const [cargando, setCargando] = useState(true);
  const [cabecera, setCabecera] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [imagenAbierta, setImagenAbierta] = useState<string | null>(null);
  const [detalleAbierto, setDetalleAbierto] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoPedido | null>(null);
  const [guardandoEstado, setGuardandoEstado] = useState(false);
  const [estadoGuardado, setEstadoGuardado] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [itemAEliminar, setItemAEliminar] = useState<any>(null);
  const [eliminandoItem, setEliminandoItem] = useState(false);
  const [itemAEditar, setItemAEditar] = useState<any>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [opciones, setOpciones] = useState<{
    sabores: { id: number; nombre: string }[];
    tamanos: { id: number; tamano: string }[];
  }>({ sabores: [], tamanos: [] });
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [agregando, setAgregando] = useState(false);
  const [guardandoNuevo, setGuardandoNuevo] = useState(false);
  const [huboCambios, setHuboCambios] = useState(false);
  const [confirmandoFin, setConfirmandoFin] = useState(false);
  const [notificando, setNotificando] = useState(false);
  const [editandoDatos, setEditandoDatos] = useState(false);
  const [guardandoDatos, setGuardandoDatos] = useState(false);

  async function handleAgregarNavidad(
    producto: ProductoCatalogo,
    { selecciones, cantidad, detalle }: DatosNavidad,
  ) {
    setGuardandoNuevo(true);
    try {
      await agregarItemPedido(
        pedidoId,
        producto.id,
        { selecciones, cantidad, detalle },
        Math.round((producto.precio_base ?? 0) * cantidad),
      );
      const { items: actualizados } = await obtenerPedidoDetalleAdmin(pedidoId);
      setItems(actualizados);
      setHuboCambios(true);
      toast.success("Producto agregado al pedido");
      setAgregando(false);
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudo agregar el producto");
    } finally {
      setGuardandoNuevo(false);
    }
  }

  async function handleGuardarEdicion() {
    if (!itemAEditar) return;
    setGuardandoEdicion(true);
    try {
      const datos: Record<string, unknown> = { ...form };
      // los selects vacíos se envían como null
      for (const k of ["tamano_id", "sabor_id"]) {
        if (k in datos) datos[k] = datos[k] === "" ? null : Number(datos[k]);
      }
      if ("cantidad" in datos) datos.cantidad = Number(datos.cantidad);
      // en torta y minicake un detalle vacío se guarda como null
      if (itemAEditar.tipo_formulario !== "galletas" && datos.detalle === "") {
        datos.detalle = null;
      }

      await modificarItemPedido(itemAEditar.item_id, datos);
      const { items: actualizados } = await obtenerPedidoDetalleAdmin(pedidoId);
      setItems(actualizados);
      setHuboCambios(true);
      toast.success("Ítem actualizado");
      setItemAEditar(null);
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudo actualizar el ítem");
    } finally {
      setGuardandoEdicion(false);
    }
  }

  useEffect(() => {
    (async () => {
      try {
        const { cabecera, items } = await obtenerPedidoDetalleAdmin(pedidoId);
        setCabecera(cabecera);
        setItems(items);
        setEstado(cabecera?.estado ?? null);
      } catch (e: any) {
        setError(e?.message ?? "Error cargando detalle");
      } finally {
        setCargando(false);
      }
    })();
  }, [pedidoId]);

  const esDelivery = !!cabecera?.metodo_envio
    ?.toLowerCase()
    .includes("delivery");

  const camposEntrega = useMemo(() => {
    const e = cabecera?.entrega;
    if (!e) return [];

    const campos: { etiqueta: string; valor: string }[] = [
      {
        etiqueta: "Recibe el titular",
        valor: e.recibe_pedido_titular ? "Sí" : "No",
      },
      { etiqueta: "Dirección", valor: e.direccion },
      { etiqueta: "Comuna", valor: e.comuna },
      { etiqueta: "Calle de referencia", valor: e.calle_referencia },
      { etiqueta: "Tipo de vivienda", valor: e.depto_o_casa },
      { etiqueta: "N° departamento", valor: e.numero_departamento },
      { etiqueta: "Observación", valor: e.observacion },
      {
        etiqueta: "Teléfono de contacto adicional",
        valor: e.receptor_telefono,
      },
    ];

    if (e.recibe_pedido_titular === false) {
      campos.push({
        etiqueta: "Recibe",
        valor: [e.receptor_nombre, e.receptor_apellido]
          .filter(Boolean)
          .join(" "),
      });
    }

    return campos.filter(
      (c) =>
        c.valor !== null &&
        c.valor !== undefined &&
        String(c.valor).trim() !== "",
    );
  }, [cabecera]);

  async function handleGuardarEstado() {
    if (!estado) return;
    setGuardandoEstado(true);
    try {
      await actualizarEstadoPedido(pedidoId, estado);
      setCabecera((c: any) => (c ? { ...c, estado } : c));

      supabase.functions
        .invoke("enviar-email-estado", {
          body: { pedidoId, nuevoEstado: estado },
        })
        .catch((e) => console.warn("No se pudo enviar correo:", e?.message));

      // Calendar: agenda al confirmar, quita si se cancela
      if (estado === "Confirmado" || estado === "Cancelado") {
        const { error } = await supabase.functions.invoke("agendar-calendar", {
          body: { pedidoId },
        });
        if (error)
          toast.warning(
            "Estado guardado, pero no se pudo actualizar Google Calendar.",
          );
        else if (estado === "Confirmado")
          toast.success("Pedido agendado en Google Calendar");
      }

      setEstadoGuardado(true);
      setTimeout(() => setEstadoGuardado(false), 3000);
    } catch (e) {
      console.error("Error al actualizar estado:", e);
    } finally {
      setGuardandoEstado(false);
    }
  }

  async function handleDescargarPdfEntrega() {
    if (!cabecera) return;
    const entrega = cabecera.entrega;
    await descargarPdfEntrega(
      {
        nombre:
          `${cabecera.cliente_nombre ?? ""} ${cabecera.cliente_apellido ?? ""}`.trim(),
        telefono: cabecera.cliente_telefono,
        direccion: entrega?.direccion ?? null,
        comuna: entrega?.comuna ?? null,
        calleReferencia: entrega?.calle_referencia ?? null,
        deptoOCasa: entrega?.depto_o_casa ?? null,
        numeroDepto: entrega?.numero_departamento,
        observacion: entrega?.observacion ?? null,
        recibePedidoTitular: entrega?.recibe_pedido_titular ?? true,
        receptorNombre: entrega?.receptor_nombre ?? null,
        receptorApellido: entrega?.receptor_apellido ?? null,
        receptorTelefono: entrega?.receptor_telefono ?? null,
      },
      `pedido-${cabecera.pedido_id}.pdf`,
    );
  }

  // Construimos el href de WhatsApp a partir de la cabecera + items ya cargados
  const waHref = useMemo(() => {
    if (!cabecera) return null;

    const itemsAdaptados = (items ?? []).map((it) => ({
      nombre_producto: it.producto_nombre ?? "Producto",
      tipo_formulario: it.tipo_formulario ?? null,
      tamano: it.tamano_personas ?? null,
      sabor_nombre: it.sabor_nombre ?? null,
      ruta_imagen_referencia: it.ruta_imagen_referencia ?? null,
      detalle: it.detalle ?? it.detalle_minicake ?? it.detalle_galletas ?? null,
      agregar_nombre_edad: it.agregar_nombre_edad ?? null,
      cantidad: it.cantidad ?? null,
      selecciones: it.selecciones_navidad ?? null,
      subtotal: it.subtotal ?? null,
    }));

    return buildWhatsAppHrefFromPedido({
      id: cabecera.pedido_id,
      contacto_nombre: cabecera.cliente_nombre,
      contacto_apellido: cabecera.cliente_apellido,
      contacto_telefono: cabecera.cliente_telefono,
      fecha_solicitud: cabecera.fecha_solicitud,
      fecha_entrega: cabecera.fecha_entrega,
      metodo_envio: cabecera.metodo_envio,
      hora_retiro: cabecera.hora_retiro,
      costo_envio: cabecera.costo_envio,
      items: itemsAdaptados,
    });
  }, [cabecera, items]);

  // Usa el estado guardado (cabecera), no el del selector sin guardar
  const puedeEditar =
    !!cabecera && ESTADOS_EDITABLES.includes(cabecera.estado as EstadoPedido);
  const editando = modoEdicion && puedeEditar;

  async function handleConfirmarEliminarItem() {
    if (!itemAEliminar) return;
    setEliminandoItem(true);
    try {
      await eliminarItemPedido(itemAEliminar.item_id);
      const { items: itemsActualizados } =
        await obtenerPedidoDetalleAdmin(pedidoId);
      setItems(itemsActualizados);
      setHuboCambios(true);
      toast.success("Ítem eliminado");
      setItemAEliminar(null);
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudo eliminar el ítem");
    } finally {
      setEliminandoItem(false);
    }
  }
  function handleClickEdicion() {
    if (!editando) {
      setModoEdicion(true);
      return;
    }
    // Si no cambió nada, sale sin preguntar
    if (huboCambios) setConfirmandoFin(true);
    else setModoEdicion(false);
  }

  function cerrarEdicion() {
    setModoEdicion(false);
    setHuboCambios(false);
    setConfirmandoFin(false);
  }

  async function terminarYNotificar() {
    setNotificando(true);
    try {
      const { error } = await supabase.functions.invoke("notificar-telegram", {
        body: { pedidoId, actualizado: true },
      });
      if (error) throw error;
      toast.success("Notificación enviada a Telegram");
      cerrarEdicion();
    } catch (e: any) {
      // Se queda en el modal para poder reintentar
      toast.error(e?.message ?? "No se pudo enviar a Telegram");
    } finally {
      setNotificando(false);
    }
  }
  async function handleGuardarNavidad({
    selecciones,
    cantidad,
    detalle,
  }: DatosNavidad) {
    if (!itemAEditar) return;
    setGuardandoEdicion(true);
    try {
      // Se conserva el precio unitario con el que se hizo el pedido
      const precio = precioUnitario(itemAEditar) ?? 0;
      await modificarItemPedido(itemAEditar.item_id, {
        selecciones,
        cantidad,
        detalle,
        subtotal: Math.round(precio * cantidad),
      });
      const { items: actualizados } = await obtenerPedidoDetalleAdmin(pedidoId);
      setItems(actualizados);
      setHuboCambios(true);
      toast.success("Ítem actualizado");
      setItemAEditar(null);
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudo actualizar el ítem");
    } finally {
      setGuardandoEdicion(false);
    }
  }

  async function handleGuardarDatos(datos: DatosPedidoEditable) {
    setGuardandoDatos(true);
    try {
      await actualizarDatosPedido(pedidoId, datos);
      const { cabecera: nueva } = await obtenerPedidoDetalleAdmin(pedidoId);
      setCabecera(nueva);
      setHuboCambios(true);

      // Si ya estaba agendado, reflejar la nueva fecha en Calendar
      if (nueva?.estado === "Confirmado") {
        const { error } = await supabase.functions.invoke("agendar-calendar", {
          body: { pedidoId },
        });
        if (error)
          toast.warning(
            "Datos guardados, pero no se pudo actualizar Google Calendar.",
          );
      }

      toast.success("Datos del pedido actualizados");
      setEditandoDatos(false);
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudieron actualizar los datos");
    } finally {
      setGuardandoDatos(false);
    }
  }

  const fechaHoy = new Date().toLocaleString("es-CL", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  // Estados de carga y error
  if (cargando) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-[#6F2521] animate-spin" />
          <p className="text-lg text-gray-600 font-medium">
            Cargando detalle del pedido...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 p-4 sm:p-6">
        <div className="max-w-2xl mx-auto mt-12">
          <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-8 h-8 text-red-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-xl font-semibold text-red-800 mb-2">
                  Error al cargar
                </h3>
                <p className="text-red-700 mb-4">{error}</p>
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white text-red-700 rounded-lg hover:bg-red-50 transition-colors font-medium"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Volver al panel
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!cabecera) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 p-4 sm:p-6">
        <div className="max-w-2xl mx-auto mt-12">
          <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 sm:p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              Pedido no encontrado
            </h3>
            <p className="text-gray-600 mb-6">
              No existe el pedido #{pedidoId}.
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#6F2521] text-white rounded-lg hover:bg-[#5a1e1a] transition-colors font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al panel
            </Link>
          </div>
        </div>
      </div>
    );
  }

  async function abrirEdicion(it: any) {
    if (it.tipo_formulario === "navidad") {
      setItemAEditar(it);
      return; // Navidad no necesita cargar sabores ni tamaños
    }

    const base: Record<string, any> = {};
    if (it.tipo_formulario === "torta") {
      base.tamano_id = it.tamano_id ?? "";
      base.sabor_id = it.sabor_id ?? "";
      base.agregar_nombre_edad = !!it.agregar_nombre_edad;
      base.detalle = it.detalle ?? "";
    } else if (it.tipo_formulario === "minicake") {
      base.sabor_id = it.sabor_id ?? "";
      base.detalle = it.detalle_minicake ?? "";
    } else if (it.tipo_formulario === "galletas") {
      base.cantidad = it.cantidad ?? 1;
      base.detalle = it.detalle_galletas ?? "";
    } else if (it.tipo_formulario === "navidad") {
      base.cantidad = it.cantidad_navidad ?? 1;
      base.detalle = it.detalle_navidad ?? "";
    }
    setForm(base);
    setItemAEditar(it);
    try {
      setOpciones(await obtenerOpcionesEdicion(it.producto_id ?? null));
    } catch (e: any) {
      toast.error(e?.message ?? "No se pudieron cargar las opciones");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Botón Volver */}
        <Link
          to="/admin"
          className="inline-flex items-center gap-2 text-[#6F2521] hover:text-[#5a1e1a] font-medium transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          Volver al panel
        </Link>

        {/* Cabecera del Pedido */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
          {/* Header con gradiente */}
          <div className="bg-gradient-to-r from-[#6F2521] to-[#8B3330] px-4 sm:px-6 py-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
                <ShoppingBag className="w-7 h-7" />
                Pedido #{cabecera.pedido_id}
              </h1>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-lg text-white font-medium text-sm w-fit">
                  <Calendar className="w-4 h-4" />
                  {ymd(
                    new Date(
                      /Z|[+-]\d{2}:\d{2}$/.test(cabecera.fecha_solicitud)
                        ? cabecera.fecha_solicitud
                        : cabecera.fecha_solicitud + "Z",
                    ),
                  )}
                </span>

                {/* Botón directo a WhatsApp (opcional extra) */}
                <button
                  type="button"
                  onClick={() => openWhatsApp(waHref)}
                  disabled={!waHref}
                  className="hidden sm:inline-flex items-center gap-2 px-4 py-2 bg-white text-[#6F2521] rounded-lg hover:bg-pink-50 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Contactar por WhatsApp"
                >
                  WhatsApp
                </button>

                {cabecera.metodo_envio?.toLowerCase().includes("delivery") && (
                  <button
                    type="button"
                    onClick={handleDescargarPdfEntrega}
                    className="hidden sm:inline-flex items-center gap-2 px-4 py-2 bg-white text-[#6F2521] rounded-lg hover:bg-pink-50 transition-colors font-semibold"
                    title="Generar PDF de datos de entrega"
                  >
                    <FileDown className="w-4 h-4" />
                    PDF entrega
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Estado del pedido */}
          <div className="px-4 sm:px-6 py-4 border-b border-gray-100 bg-gray-50/50">
            <h2 className="text-sm font-semibold text-gray-600 mb-3 uppercase tracking-wider">
              Estado del pedido
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={estado ?? ""}
                onChange={(e) => {
                  setEstado(e.target.value as EstadoPedido);
                  setEstadoGuardado(false);
                }}
                className={`px-4 py-2 rounded-xl border-2 font-semibold text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#6F2521]/20 ${estado ? ESTADO_ESTILOS[estado] : "border-gray-200 text-gray-500"}`}
              >
                {ESTADOS.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </select>
              <button
                onClick={handleGuardarEstado}
                disabled={guardandoEstado || estado === cabecera?.estado}
                className="inline-flex items-center gap-2 px-5 py-2 bg-[#6F2521] text-white rounded-xl font-semibold text-sm hover:bg-[#5a1e1a] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {guardandoEstado ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Guardando…
                  </>
                ) : estadoGuardado ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Guardado
                  </>
                ) : (
                  "Guardar estado"
                )}
              </button>
              {puedeEditar && (
                <>
                  <button
                    type="button"
                    onClick={handleClickEdicion}
                    className={`inline-flex items-center gap-2 px-5 py-2 rounded-xl font-semibold text-sm border-2 transition-all ${
                      editando
                        ? "bg-[#6F2521]/10 border-[#6F2521] text-[#6F2521]"
                        : "bg-white border-gray-200 text-gray-700 hover:border-[#6F2521] hover:text-[#6F2521]"
                    }`}
                  >
                    <Pencil className="w-4 h-4" />
                    {editando ? "Terminar edición" : "Editar pedido"}
                  </button>

                  {editando && (
                    <button
                      type="button"
                      onClick={() => setAgregando(true)}
                      className="inline-flex items-center gap-2 px-5 py-2 rounded-xl font-semibold text-sm border-2 bg-white border-gray-200 text-gray-700 hover:border-[#6F2521] hover:text-[#6F2521] transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      Agregar producto
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Información del Cliente */}
          <div className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <User className="w-5 h-5 text-[#6F2521]" />
                Información del Cliente
              </h2>
              {editando && (
                <button
                  type="button"
                  onClick={() => setEditandoDatos(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm border-2 bg-white border-gray-200 text-gray-700 hover:border-[#6F2521] hover:text-[#6F2521] transition-all"
                >
                  <Pencil className="w-4 h-4" />
                  Editar datos
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Nombre */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#6F2521]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-[#6F2521]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 mb-1">Cliente</p>
                    <p className="font-semibold text-gray-800 truncate">
                      {cabecera.cliente_nombre ?? "—"}{" "}
                      {cabecera.cliente_apellido ?? ""}
                    </p>
                  </div>
                </div>
              </div>

              {/* Teléfono – hace click y abre WhatsApp con el detalle */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#6F2521]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5 text-[#6F2521]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 mb-1">Teléfono</p>
                    {cabecera.cliente_telefono ? (
                      <button
                        type="button"
                        onClick={() => openWhatsApp(waHref)}
                        disabled={!waHref}
                        className="font-semibold text-[#6F2521] hover:text-[#8B3330] underline underline-offset-2 disabled:no-underline disabled:text-gray-400"
                        title="Abrir WhatsApp con el detalle del pedido"
                      >
                        {cabecera.cliente_telefono}
                      </button>
                    ) : (
                      <span className="font-semibold text-gray-400">—</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Fecha y hora */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 sm:col-span-2 lg:col-span-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#6F2521]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-[#6F2521]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 mb-1">
                      Fecha de solicitud
                    </p>
                    <p className="font-semibold text-gray-800">
                      {fmtFecha(cabecera.fecha_solicitud)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Correo */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#6F2521]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5 text-[#6F2521]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 mb-1">Correo</p>
                    <p className="font-semibold text-gray-800 truncate">
                      {cabecera.cliente_email ?? "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Fecha de entrega */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#6F2521]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-[#6F2521]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 mb-1">
                      Fecha de entrega
                    </p>
                    <p className="font-semibold text-gray-800">
                      {" "}
                      {fmtFechaEntrega(cabecera.fecha_entrega)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Envío */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#6F2521]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Truck className="w-5 h-5 text-[#6F2521]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500 mb-1">Envío</p>
                    <p className="font-semibold text-gray-800">
                      {cabecera.metodo_envio ?? "—"}
                      {cabecera.hora_retiro ? ` · ${cabecera.hora_retiro}` : ""}
                    </p>
                  </div>
                </div>
              </div>
            </div>
            {esDelivery && camposEntrega.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-[#6F2521]" />
                  Datos de delivery
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {camposEntrega.map(({ etiqueta, valor }) => (
                    <div
                      key={etiqueta}
                      className="bg-gray-50 rounded-xl p-4 border border-gray-200"
                    >
                      <p className="text-xs text-gray-500 mb-1">{etiqueta}</p>
                      <p className="font-semibold text-gray-800 break-words">
                        {valor}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ítems del Pedido */}
        <div className="p-4 sm:p-6 space-y-8">
          {!items.length ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-600 font-medium">
                Este pedido no tiene ítems asociados.
              </p>
            </div>
          ) : (
            <>
              {/* ── TABLA TORTAS ── */}
              {items.some((it) => it.tipo_formulario === "torta") && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <Cake className="w-5 h-5 text-[#6F2521]" />
                    Tortas
                  </h3>

                  {/* Desktop */}
                  <div className="hidden lg:block overflow-x-auto rounded-xl border border-gray-200">
                    <table className="min-w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Producto
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Personas
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Sabor
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Personalizado
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Imagen
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Detalle
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {items
                          .filter((it) => it.tipo_formulario === "torta")
                          .map((it, idx) => (
                            <tr
                              key={it.item_id}
                              className={`border-b last:border-0 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}
                            >
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  {it.producto_imagen && (
                                    <img
                                      src={it.producto_imagen}
                                      alt={it.producto_nombre ?? ""}
                                      className="w-14 h-14 object-cover rounded-lg border-2 border-gray-200 flex-shrink-0"
                                    />
                                  )}
                                  <span className="font-medium text-gray-800">
                                    {it.producto_nombre ?? "—"}
                                  </span>
                                  {editando && (
                                    <BotonesItem
                                      disabledEliminar={items.length <= 1}
                                      onEliminar={() => setItemAEliminar(it)}
                                      onEditar={() => abrirEdicion(it)}
                                    />
                                  )}
                                </div>
                              </td>
                              <td className="p-4">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium">
                                  <Users className="w-4 h-4" />
                                  {it.tamano_personas ?? "—"}
                                </span>
                              </td>
                              <td className="p-4">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium">
                                  <Cake className="w-4 h-4" />
                                  {it.sabor_nombre ?? "—"}
                                </span>
                              </td>

                              <td className="p-4">
                                <span
                                  className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium ${it.agregar_nombre_edad ? "bg-amber-50 text-amber-700" : "bg-gray-100 text-gray-600"}`}
                                >
                                  {it.agregar_nombre_edad == null
                                    ? "—"
                                    : it.agregar_nombre_edad
                                      ? "Sí"
                                      : "No"}
                                </span>
                              </td>

                              <td className="p-4">
                                <span
                                  onClick={() => {
                                    if (!it.ruta_imagen_referencia) return;
                                    setImagenAbierta(
                                      importarImagenReferenciaPorRuta(
                                        it.ruta_imagen_referencia,
                                        it.tipo_formulario,
                                      ),
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${it.ruta_imagen_referencia ? "bg-indigo-50 text-indigo-700 cursor-pointer hover:bg-indigo-100" : "bg-gray-100 text-gray-400"}`}
                                >
                                  <Eye className="w-4 h-4" />
                                  {it.ruta_imagen_referencia ? "Ver" : "—"}
                                </span>
                              </td>
                              <td className="p-4">
                                <span
                                  onClick={() => {
                                    if (!it.detalle) return;
                                    setDetalleAbierto(it.detalle);
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${it.detalle ? "bg-indigo-50 text-indigo-700 cursor-pointer hover:bg-indigo-100" : "bg-gray-100 text-gray-400"}`}
                                >
                                  <AlbumIcon className="w-4 h-4" />
                                  {it.detalle ? "Ver" : "—"}
                                </span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile - Tortas */}
                  <div className="lg:hidden space-y-4">
                    {items
                      .filter((it) => it.tipo_formulario === "torta")
                      .map((it) => (
                        <div
                          key={it.item_id}
                          className="bg-gray-50 rounded-xl border-2 border-gray-200 overflow-hidden hover:border-[#6F2521] transition-colors"
                        >
                          <div className="bg-white p-4 flex items-center gap-3 border-b border-gray-200">
                            {it.producto_imagen && (
                              <img
                                src={it.producto_imagen}
                                alt={it.producto_nombre ?? ""}
                                className="w-16 h-16 object-cover rounded-lg border-2 border-gray-200 flex-shrink-0"
                              />
                            )}
                            <h3 className="font-semibold text-gray-800 text-lg truncate">
                              {it.producto_nombre ?? "—"}
                            </h3>
                            {editando && (
                              <BotonesItem
                                disabledEliminar={items.length <= 1}
                                onEliminar={() => setItemAEliminar(it)}
                                onEditar={() => abrirEdicion(it)}
                              />
                            )}
                          </div>
                          <div className="p-4 space-y-3">
                            {[
                              {
                                icon: <Users className="w-4 h-4" />,
                                label: "Personas",
                                value: it.tamano_personas ?? "—",
                                bg: "bg-blue-50",
                              },
                              {
                                icon: <Cake className="w-4 h-4" />,
                                label: "Sabor",
                                value: it.sabor_nombre ?? "—",
                                bg: "bg-purple-50",
                              },
                              {
                                icon: null,
                                label: "Personalizado",
                                value:
                                  it.agregar_nombre_edad == null
                                    ? "—"
                                    : it.agregar_nombre_edad
                                      ? "Sí"
                                      : "No",
                                bg: it.agregar_nombre_edad
                                  ? "bg-amber-50"
                                  : "bg-gray-100",
                              },
                            ].map(({ icon, label, value, bg }) => (
                              <div
                                key={label}
                                className="flex items-center justify-between"
                              >
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  {icon}
                                  {label}
                                </span>
                                <span
                                  className={`font-medium text-gray-800 ${bg} px-3 py-1 rounded-lg text-sm`}
                                >
                                  {value}
                                </span>
                              </div>
                            ))}
                            {it.ruta_imagen_referencia && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  <Eye className="w-4 h-4" />
                                  Imagen
                                </span>
                                <span
                                  onClick={() =>
                                    setImagenAbierta(
                                      importarImagenReferenciaPorRuta(
                                        it.ruta_imagen_referencia,
                                        it.tipo_formulario,
                                      ),
                                    )
                                  }
                                  className="font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg text-sm cursor-pointer hover:bg-indigo-100"
                                >
                                  Ver imagen
                                </span>
                              </div>
                            )}
                            {it.detalle && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  <AlbumIcon className="w-4 h-4" />
                                  Detalle
                                </span>
                                <span
                                  onClick={() => setDetalleAbierto(it.detalle)}
                                  className="font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg text-sm cursor-pointer hover:bg-indigo-100"
                                >
                                  Ver detalle
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ── TABLA GALLETAS ── */}
              {items.some((it) => it.tipo_formulario === "galletas") && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <Cookie className="w-5 h-5 text-[#6F2521]" />
                    Galletas
                  </h3>

                  {/* Desktop */}
                  <div className="hidden lg:block overflow-x-auto rounded-xl border border-gray-200">
                    <table className="min-w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Producto
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Cantidad
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Imagen ref.
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Detalle
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {items
                          .filter((it) => it.tipo_formulario === "galletas")
                          .map((it, idx) => (
                            <tr
                              key={it.item_id}
                              className={`border-b last:border-0 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}
                            >
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  {it.producto_imagen && (
                                    <img
                                      src={it.producto_imagen}
                                      alt={it.producto_nombre ?? ""}
                                      className="w-14 h-14 object-cover rounded-lg border-2 border-gray-200 flex-shrink-0"
                                    />
                                  )}
                                  <span className="font-medium text-gray-800">
                                    {it.producto_nombre ?? "—"}
                                  </span>
                                  {editando && (
                                    <BotonesItem
                                      disabledEliminar={items.length <= 1}
                                      onEliminar={() => setItemAEliminar(it)}
                                      onEditar={() => abrirEdicion(it)}
                                    />
                                  )}
                                </div>
                              </td>
                              <td className="p-4">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-50 text-yellow-700 rounded-lg text-sm font-medium">
                                  <Cookie className="w-4 h-4" />
                                  {it.cantidad ? `${it.cantidad} unid.` : "—"}
                                </span>
                              </td>

                              <td className="p-4">
                                <span
                                  onClick={() => {
                                    if (!it.ruta_imagen_referencia) return;
                                    setImagenAbierta(
                                      importarImagenReferenciaPorRuta(
                                        it.ruta_imagen_referencia,
                                        it.tipo_formulario,
                                      ),
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${it.ruta_imagen_referencia ? "bg-indigo-50 text-indigo-700 cursor-pointer hover:bg-indigo-100" : "bg-gray-100 text-gray-400"}`}
                                >
                                  <Eye className="w-4 h-4" />
                                  {it.ruta_imagen_referencia ? "Ver" : "—"}
                                </span>
                              </td>
                              <td className="p-4">
                                <span
                                  onClick={() => {
                                    if (!it.detalle_galletas) return;
                                    setDetalleAbierto(it.detalle_galletas);
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${it.detalle_galletas ? "bg-indigo-50 text-indigo-700 cursor-pointer hover:bg-indigo-100" : "bg-gray-100 text-gray-400"}`}
                                >
                                  <AlbumIcon className="w-4 h-4" />
                                  {it.detalle_galletas ? "Ver" : "—"}
                                </span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile - Galletas */}
                  <div className="lg:hidden space-y-4">
                    {items
                      .filter((it) => it.tipo_formulario === "galletas")
                      .map((it) => (
                        <div
                          key={it.item_id}
                          className="bg-gray-50 rounded-xl border-2 border-gray-200 overflow-hidden hover:border-[#6F2521] transition-colors"
                        >
                          <div className="bg-white p-4 flex items-center gap-3 border-b border-gray-200">
                            {it.producto_imagen && (
                              <img
                                src={it.producto_imagen}
                                alt={it.producto_nombre ?? ""}
                                className="w-16 h-16 object-cover rounded-lg border-2 border-gray-200 flex-shrink-0"
                              />
                            )}
                            <h3 className="font-semibold text-gray-800 text-lg truncate">
                              {it.producto_nombre ?? "—"}
                            </h3>
                            {editando && (
                              <BotonesItem
                                disabledEliminar={items.length <= 1}
                                onEliminar={() => setItemAEliminar(it)}
                                onEditar={() => abrirEdicion(it)}
                              />
                            )}
                          </div>
                          <div className="p-4 space-y-3">
                            {[
                              {
                                icon: <Cookie className="w-4 h-4" />,
                                label: "Cantidad",
                                value: it.cantidad
                                  ? `${it.cantidad} unid.`
                                  : "—",
                                bg: "bg-yellow-50",
                              },
                            ].map(({ icon, label, value, bg }) => (
                              <div
                                key={label}
                                className="flex items-center justify-between"
                              >
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  {icon}
                                  {label}
                                </span>
                                <span
                                  className={`font-medium text-gray-800 ${bg} px-3 py-1 rounded-lg text-sm`}
                                >
                                  {value}
                                </span>
                              </div>
                            ))}
                            {it.ruta_imagen_referencia && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  <Eye className="w-4 h-4" />
                                  Imagen ref.
                                </span>
                                <span
                                  onClick={() =>
                                    setImagenAbierta(
                                      importarImagenReferenciaPorRuta(
                                        it.ruta_imagen_referencia,
                                        it.tipo_formulario,
                                      ),
                                    )
                                  }
                                  className="font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg text-sm cursor-pointer hover:bg-indigo-100"
                                >
                                  Ver imagen
                                </span>
                              </div>
                            )}
                            {it.detalle_galletas && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  <AlbumIcon className="w-4 h-4" />
                                  Detalle
                                </span>
                                <span
                                  onClick={() =>
                                    setDetalleAbierto(it.detalle_galletas)
                                  }
                                  className="font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg text-sm cursor-pointer hover:bg-indigo-100"
                                >
                                  Ver detalle
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ── TABLA MINICAKES ── */}
              {items.some((it) => it.tipo_formulario === "minicake") && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <Cake className="w-5 h-5 text-[#6F2521]" />
                    Mini Cakes
                  </h3>

                  {/* Desktop */}
                  <div className="hidden lg:block overflow-x-auto rounded-xl border border-gray-200">
                    <table className="min-w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Producto
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Sabor
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Imagen
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Detalle
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {items
                          .filter((it) => it.tipo_formulario === "minicake")
                          .map((it, idx) => (
                            <tr
                              key={it.item_id}
                              className={`border-b last:border-0 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}
                            >
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  {it.producto_imagen && (
                                    <img
                                      src={it.producto_imagen}
                                      alt={it.producto_nombre ?? ""}
                                      className="w-14 h-14 object-cover rounded-lg border-2 border-gray-200 flex-shrink-0"
                                    />
                                  )}
                                  <span className="font-medium text-gray-800">
                                    {it.producto_nombre ?? "—"}
                                  </span>
                                  {editando && (
                                    <BotonesItem
                                      disabledEliminar={items.length <= 1}
                                      onEliminar={() => setItemAEliminar(it)}
                                      onEditar={() => abrirEdicion(it)}
                                    />
                                  )}
                                </div>
                              </td>
                              <td className="p-4">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-sm font-medium">
                                  <Cake className="w-4 h-4" />
                                  {it.sabor_nombre ?? "—"}
                                </span>
                              </td>

                              <td className="p-4">
                                <span
                                  onClick={() => {
                                    if (!it.ruta_imagen_referencia) return;
                                    setImagenAbierta(
                                      importarImagenReferenciaPorRuta(
                                        it.ruta_imagen_referencia,
                                        it.tipo_formulario,
                                      ),
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${it.ruta_imagen_referencia ? "bg-indigo-50 text-indigo-700 cursor-pointer hover:bg-indigo-100" : "bg-gray-100 text-gray-400"}`}
                                >
                                  <Eye className="w-4 h-4" />
                                  {it.ruta_imagen_referencia ? "Ver" : "—"}
                                </span>
                              </td>
                              <td className="p-4">
                                <span
                                  onClick={() => {
                                    if (!it.detalle_minicake) return;
                                    setDetalleAbierto(it.detalle_minicake);
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${it.detalle_minicake ? "bg-indigo-50 text-indigo-700 cursor-pointer hover:bg-indigo-100" : "bg-gray-100 text-gray-400"}`}
                                >
                                  <AlbumIcon className="w-4 h-4" />
                                  {it.detalle_minicake ? "Ver" : "—"}
                                </span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile - MiniCakes */}
                  <div className="lg:hidden space-y-4">
                    {items
                      .filter((it) => it.tipo_formulario === "minicake")
                      .map((it) => (
                        <div
                          key={it.item_id}
                          className="bg-gray-50 rounded-xl border-2 border-gray-200 overflow-hidden hover:border-[#6F2521] transition-colors"
                        >
                          <div className="bg-white p-4 flex items-center gap-3 border-b border-gray-200">
                            {it.producto_imagen && (
                              <img
                                src={it.producto_imagen}
                                alt={it.producto_nombre ?? ""}
                                className="w-16 h-16 object-cover rounded-lg border-2 border-gray-200 flex-shrink-0"
                              />
                            )}
                            <h3 className="font-semibold text-gray-800 text-lg truncate">
                              {it.producto_nombre ?? "—"}
                            </h3>
                            {editando && (
                              <BotonesItem
                                disabledEliminar={items.length <= 1}
                                onEliminar={() => setItemAEliminar(it)}
                                onEditar={() => abrirEdicion(it)}
                              />
                            )}
                          </div>
                          <div className="p-4 space-y-3">
                            {[
                              {
                                icon: <Cake className="w-4 h-4" />,
                                label: "Sabor",
                                value: it.sabor_nombre ?? "—",
                                bg: "bg-purple-50",
                              },
                            ].map(({ icon, label, value, bg }) => (
                              <div
                                key={label}
                                className="flex items-center justify-between"
                              >
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  {icon}
                                  {label}
                                </span>
                                <span
                                  className={`font-medium text-gray-800 ${bg} px-3 py-1 rounded-lg text-sm`}
                                >
                                  {value}
                                </span>
                              </div>
                            ))}
                            {it.ruta_imagen_referencia && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  <Eye className="w-4 h-4" />
                                  Imagen
                                </span>
                                <span
                                  onClick={() =>
                                    setImagenAbierta(
                                      importarImagenReferenciaPorRuta(
                                        it.ruta_imagen_referencia,
                                        it.tipo_formulario,
                                      ),
                                    )
                                  }
                                  className="font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg text-sm cursor-pointer hover:bg-indigo-100"
                                >
                                  Ver imagen
                                </span>
                              </div>
                            )}
                            {it.detalle_minicake && (
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  <AlbumIcon className="w-4 h-4" />
                                  Detalle
                                </span>
                                <span
                                  onClick={() =>
                                    setDetalleAbierto(it.detalle_minicake)
                                  }
                                  className="font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg text-sm cursor-pointer hover:bg-indigo-100"
                                >
                                  Ver detalle
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* ── TABLA NAVIDAD ── */}
              {items.some((it) => it.tipo_formulario === "navidad") && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <Gift className="w-5 h-5 text-[#6F2521]" />
                    Navidad
                  </h3>

                  {/* Desktop */}
                  <div className="hidden lg:block overflow-x-auto rounded-xl border border-gray-200">
                    <table className="min-w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Producto
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Cantidad
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Selecciones
                          </th>
                          <th className="text-left p-4 text-sm font-semibold text-gray-700">
                            Detalle
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {items
                          .filter((it) => it.tipo_formulario === "navidad")
                          .map((it, idx) => {
                            const sels = normalizarSelecciones(
                              it.selecciones_navidad,
                            );
                            return (
                              <tr
                                key={it.item_id}
                                className={`border-b last:border-0 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}
                              >
                                <td className="p-4">
                                  <div className="flex items-center gap-3">
                                    {it.producto_imagen && (
                                      <img
                                        src={it.producto_imagen}
                                        alt={it.producto_nombre ?? ""}
                                        className="w-14 h-14 object-cover rounded-lg border-2 border-gray-200 flex-shrink-0"
                                      />
                                    )}
                                    <span className="font-medium text-gray-800">
                                      {it.producto_nombre ?? "—"}
                                    </span>
                                    {editando && (
                                      <BotonesItem
                                        disabledEliminar={items.length <= 1}
                                        onEliminar={() => setItemAEliminar(it)}
                                        onEditar={() => abrirEdicion(it)}
                                      />
                                    )}
                                  </div>
                                </td>
                                <td className="p-4">
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-sm font-medium">
                                    <Gift className="w-4 h-4" />
                                    {it.cantidad_navidad
                                      ? `${it.cantidad_navidad} unid.`
                                      : "—"}
                                  </span>
                                </td>
                                <td className="p-4">
                                  {sels.length ? (
                                    <div className="flex flex-wrap gap-1.5 max-w-md">
                                      {sels.map((s, i) => (
                                        <span
                                          key={i}
                                          className="px-2.5 py-1 bg-red-50 text-red-800 rounded-lg text-xs font-medium"
                                        >
                                          {s.label ? (
                                            <>
                                              <b>{s.label}:</b> {s.value}
                                            </>
                                          ) : (
                                            s.value
                                          )}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-gray-400">—</span>
                                  )}
                                </td>
                                <td className="p-4">
                                  <span
                                    onClick={() => {
                                      if (!it.detalle_navidad) return;
                                      setDetalleAbierto(it.detalle_navidad);
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium ${it.detalle_navidad ? "bg-indigo-50 text-indigo-700 cursor-pointer hover:bg-indigo-100" : "bg-gray-100 text-gray-400"}`}
                                  >
                                    <AlbumIcon className="w-4 h-4" />
                                    {it.detalle_navidad ? "Ver" : "—"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile - Navidad */}
                  <div className="lg:hidden space-y-4">
                    {items
                      .filter((it) => it.tipo_formulario === "navidad")
                      .map((it) => {
                        const sels = normalizarSelecciones(
                          it.selecciones_navidad,
                        );
                        return (
                          <div
                            key={it.item_id}
                            className="bg-gray-50 rounded-xl border-2 border-gray-200 overflow-hidden hover:border-[#6F2521] transition-colors"
                          >
                            <div className="bg-white p-4 flex items-center gap-3 border-b border-gray-200">
                              {it.producto_imagen && (
                                <img
                                  src={it.producto_imagen}
                                  alt={it.producto_nombre ?? ""}
                                  className="w-16 h-16 object-cover rounded-lg border-2 border-gray-200 flex-shrink-0"
                                />
                              )}
                              <h3 className="font-semibold text-gray-800 text-lg truncate">
                                {it.producto_nombre ?? "—"}
                              </h3>
                              {editando && (
                                <BotonesItem
                                  disabledEliminar={items.length <= 1}
                                  onEliminar={() => setItemAEliminar(it)}
                                  onEditar={() => abrirEdicion(it)}
                                />
                              )}
                            </div>
                            <div className="p-4 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 flex items-center gap-2">
                                  <Gift className="w-4 h-4" />
                                  Cantidad
                                </span>
                                <span className="font-medium text-gray-800 bg-green-50 px-3 py-1 rounded-lg text-sm">
                                  {it.cantidad_navidad
                                    ? `${it.cantidad_navidad} unid.`
                                    : "—"}
                                </span>
                              </div>
                              {sels.length > 0 && (
                                <div>
                                  <span className="text-sm text-gray-600">
                                    Selecciones
                                  </span>
                                  <div className="flex flex-wrap gap-1.5 mt-2">
                                    {sels.map((s, i) => (
                                      <span
                                        key={i}
                                        className="px-2.5 py-1 bg-red-50 text-red-800 rounded-lg text-xs font-medium"
                                      >
                                        {s.label ? (
                                          <>
                                            <b>{s.label}:</b> {s.value}
                                          </>
                                        ) : (
                                          s.value
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {it.detalle_navidad && (
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-gray-600 flex items-center gap-2">
                                    <AlbumIcon className="w-4 h-4" />
                                    Detalle
                                  </span>
                                  <span
                                    onClick={() =>
                                      setDetalleAbierto(it.detalle_navidad)
                                    }
                                    className="font-medium text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg text-sm cursor-pointer hover:bg-indigo-100"
                                  >
                                    Ver detalle
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
              {/* ── RESUMEN DE PAGO ── */}
              {items.some((it) => it.subtotal != null) && (
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                      <Receipt className="w-5 h-5 text-[#6F2521]" />
                      Resumen del pedido
                    </h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50/50 border-b border-gray-200 text-gray-600">
                          <th className="text-left px-4 py-3 font-semibold">
                            Producto
                          </th>
                          <th className="text-right px-4 py-3 font-semibold">
                            Cant.
                          </th>
                          <th className="text-right px-4 py-3 font-semibold">
                            Precio.
                          </th>
                          <th className="text-right px-4 py-3 font-semibold">
                            Subtotal
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {items.map((it) => {
                          const esperado =
                            (precioUnitario(it) ?? 0) * cantidadItem(it);
                          const descuadra =
                            it.subtotal != null &&
                            Math.round(esperado) !==
                              Math.round(Number(it.subtotal));
                          return (
                            <tr key={it.item_id}>
                              <td className="px-4 py-3 text-gray-700">
                                {it.producto_nombre ?? "—"}
                              </td>
                              <td className="px-4 py-3 text-right text-gray-700">
                                {cantidadItem(it)}
                              </td>
                              <td className="px-4 py-3 text-right text-gray-700 whitespace-nowrap">
                                {fmtCLP(precioUnitario(it))}
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-gray-800 whitespace-nowrap">
                                {fmtCLP(it.subtotal)}
                                {descuadra && (
                                  <span
                                    title="El subtotal no coincide con precio × cantidad"
                                    className="ml-1 text-amber-600"
                                  >
                                    ⚠
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {(cabecera.costo_envio ?? 0) > 0 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm">
                      <span className="text-gray-700">
                        Envío ({cabecera.metodo_envio})
                      </span>
                      <span className="font-medium text-gray-800">
                        {fmtCLP(cabecera.costo_envio)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between px-4 py-4 bg-[#6F2521]/5 border-t border-gray-200">
                    <span className="font-semibold text-gray-800">Total</span>
                    <span className="text-xl font-bold text-[#6F2521]">
                      {fmtCLP(totalPedido(items, cabecera.costo_envio))}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {imagenAbierta && (
        <div
          className="fixed inset-0 bg-black/60 flex justify-center items-center z-50"
          onClick={() => setImagenAbierta(null)}
        >
          <img
            className="max-w-[80%] max-h-[80%]"
            src={imagenAbierta}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {detalleAbierto && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4"
          onClick={() => setDetalleAbierto(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-hidden transform transition-all"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-pink-500 to-purple-600 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
                  />
                </svg>
                Detalle del pedido
              </h3>
              <button
                onClick={() => setDetalleAbierto(null)}
                className="text-white hover:bg-white/20 rounded-full p-2 transition-all"
                aria-label="Cerrar modal"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-6 overflow-y-auto max-h-[calc(85vh-80px)]">
              <div className="bg-gradient-to-br from-pink-50 to-purple-50 rounded-xl p-5 border border-pink-100">
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap break-words">
                  {detalleAbierto}
                </p>
              </div>
            </div>

            {/* Footer opcional */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
              <button
                onClick={() => setDetalleAbierto(null)}
                className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold py-3 rounded-lg hover:shadow-lg transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
      {itemAEliminar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => !eliminandoItem && setItemAEliminar(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-7 h-7 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 text-center mb-2">
              ¿Quitar este ítem?
            </h3>
            <p className="text-gray-600 text-center text-sm mb-6">
              Se quitará{" "}
              <span className="font-semibold">
                {itemAEliminar.producto_nombre ?? "el producto"}
              </span>{" "}
              del pedido #{cabecera.pedido_id}, junto con su imagen de
              referencia. Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setItemAEliminar(null)}
                disabled={eliminandoItem}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarEliminarItem}
                disabled={eliminandoItem}
                className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {eliminandoItem && <Loader2 className="w-5 h-5 animate-spin" />}
                {eliminandoItem ? "Quitando..." : "Quitar"}
              </button>
            </div>
          </div>
        </div>
      )}
      {itemAEditar && itemAEditar.tipo_formulario === "navidad" && (
        <ModalEditarNavidad
          item={itemAEditar}
          enviando={guardandoEdicion}
          onGuardar={handleGuardarNavidad}
          onCerrar={() => setItemAEditar(null)}
        />
      )}
      {itemAEditar && itemAEditar.tipo_formulario !== "navidad" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => !guardandoEdicion && setItemAEditar(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-gray-800 mb-1">
              Editar ítem
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              {itemAEditar.producto_nombre ?? "Producto"}
            </p>

            <div className="space-y-4">
              {itemAEditar.tipo_formulario === "torta" && (
                <>
                  <label className="block text-sm font-medium text-gray-700">
                    Tamaño
                    <select
                      value={form.tamano_id ?? ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, tamano_id: e.target.value }))
                      }
                      className="mt-1 w-full px-3 py-2 border-2 border-gray-200 rounded-xl"
                    >
                      <option value="">— Sin tamaño —</option>
                      {opciones.tamanos.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.tamano}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <input
                      type="checkbox"
                      checked={!!form.agregar_nombre_edad}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          agregar_nombre_edad: e.target.checked,
                        }))
                      }
                    />
                    Personalizado (nombre y edad)
                  </label>
                </>
              )}

              {(itemAEditar.tipo_formulario === "torta" ||
                itemAEditar.tipo_formulario === "minicake") && (
                <label className="block text-sm font-medium text-gray-700">
                  Sabor
                  <select
                    value={form.sabor_id ?? ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, sabor_id: e.target.value }))
                    }
                    className="mt-1 w-full px-3 py-2 border-2 border-gray-200 rounded-xl"
                  >
                    <option value="">— Sin sabor —</option>
                    {opciones.sabores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {(itemAEditar.tipo_formulario === "galletas" ||
                itemAEditar.tipo_formulario === "navidad") && (
                <label className="block text-sm font-medium text-gray-700">
                  Cantidad
                  <input
                    type="number"
                    min={1}
                    value={form.cantidad ?? 1}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, cantidad: e.target.value }))
                    }
                    className="mt-1 w-full px-3 py-2 border-2 border-gray-200 rounded-xl"
                  />
                </label>
              )}

              <label className="block text-sm font-medium text-gray-700">
                Detalle
                <textarea
                  rows={4}
                  value={form.detalle ?? ""}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, detalle: e.target.value }))
                  }
                  className="mt-1 w-full px-3 py-2 border-2 border-gray-200 rounded-xl"
                />
              </label>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setItemAEditar(null)}
                disabled={guardandoEdicion}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleGuardarEdicion}
                disabled={guardandoEdicion}
                className="flex-1 px-4 py-3 rounded-xl bg-[#6F2521] text-white font-semibold hover:bg-[#5a1e1a] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {guardandoEdicion && (
                  <Loader2 className="w-5 h-5 animate-spin" />
                )}
                {guardandoEdicion ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
      {agregando && (
        <ModalAgregarProducto
          enviando={guardandoNuevo}
          onGuardarNavidad={handleAgregarNavidad}
          onCerrar={() => setAgregando(false)}
        />
      )}
      {confirmandoFin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => !notificando && setConfirmandoFin(false)}
        >
          <div
            className="relative bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setConfirmandoFin(false)}
              disabled={notificando}
              aria-label="Cerrar y seguir editando"
              className="absolute top-3 right-3 p-2 rounded-full text-gray-400 hover:bg-gray-100 disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-gray-800 mb-2">
              ¿Enviar la actualización a Telegram?
            </h3>
            <p className="text-gray-600 text-sm mb-6">
              Se enviará el pedido #{cabecera.pedido_id} con los cambios y el
              mensaje "Pedido actualizado el {fechaHoy}".
            </p>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={terminarYNotificar}
                disabled={notificando}
                className="px-4 py-3 rounded-xl bg-[#6F2521] text-white font-semibold hover:bg-[#5a1e1a] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {notificando && <Loader2 className="w-5 h-5 animate-spin" />}
                {notificando ? "Enviando..." : "Terminar y enviar a Telegram"}
              </button>
              <button
                type="button"
                onClick={cerrarEdicion}
                disabled={notificando}
                className="px-4 py-3 rounded-xl border-2 border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Terminar sin enviar
              </button>
              <button
                type="button"
                onClick={() => setConfirmandoFin(false)}
                disabled={notificando}
                className="px-4 py-3 rounded-xl font-semibold text-gray-500 hover:bg-gray-50 disabled:opacity-50"
              >
                Seguir editando
              </button>
            </div>
          </div>
        </div>
      )}

      {editandoDatos && (
        <ModalEditarDatosPedido
          cabecera={cabecera}
          enviando={guardandoDatos}
          onGuardar={handleGuardarDatos}
          onCerrar={() => setEditandoDatos(false)}
        />
      )}
    </div>
  );
}
