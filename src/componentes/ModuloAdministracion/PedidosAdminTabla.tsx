// src/componentes/PedidosAdminTabla.tsx
import { usePedidosAdmin } from "../../hooks/usePedidosAdmin";
import type {
  EstadoPedido,
  PedidoResumen,
} from "../../assets/types-interfaces/types";
import { Link } from "react-router-dom";
import {
  Calendar,
  User,
  Phone,
  FileText,
  Loader2,
  Package,
  Search,
  ArrowUpDown,
  Tag,
  Clock,
  Download,
  CheckSquare,
  Square,
  FileSpreadsheet,
  Trash2,
  Truck,
} from "lucide-react";
import { generarPdfEntrega } from "../../utils/pdfEntrega";
import {
  obtenerDetallesEntregaPorPedidos,
  eliminarPedido,
  obtenerResumenPorPedidos,
} from "../../hooks/useOrders";
import { descargarExcelEntrega } from "../../utils/excelEntrega";
import { toast } from "react-toastify";
import { generarPdfPedido } from "../../utils/pdfPedido";
import { pdfAImagenes } from "../../utils/pdfAImagenes";

const ESTADO_ESTILOS: Record<EstadoPedido, string> = {
  "En revisión": "bg-amber-100 text-amber-800 border border-amber-300",
  Contactado: "bg-blue-100 text-blue-800 border border-blue-300",
  Confirmado: "bg-green-100 text-green-800 border border-green-300",
  "En camino": "bg-indigo-100 text-indigo-800 border border-indigo-300",
  Entregado: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  Cancelado: "bg-red-100 text-red-800 border border-red-300",
};

function BadgeEstado({ estado }: { estado: EstadoPedido | null }) {
  if (!estado) return <span className="text-gray-400 text-sm">—</span>;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${ESTADO_ESTILOS[estado] ?? "bg-gray-100 text-gray-700"}`}
    >
      {estado}
    </span>
  );
}
function fmtFechaEntrega(fecha: string | null | undefined) {
  if (!fecha) return "—";
  const [y, m, d] = fecha.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

import { useMemo, useState } from "react";

// utils que ya tienes
import {
  openWhatsApp,
  buildWhatsAppHrefFromPedido,
  fetchPedidoParaWA,
} from "../../utils/whatsapp";
//

export default function PedidosAdminTabla() {
  const { data, cargando, error } = usePedidosAdmin();

  const [busqueda, setBusqueda] = useState("");
  const [ordenAscendente, setOrdenAscendente] = useState(false);
  const [enviandoWA, setEnviandoWA] = useState<number | null>(null);

  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set());
  const [descargandoZip, setDescargandoZip] = useState(false);
  const [descargandoExcel, setDescargandoExcel] = useState(false);

  const [pedidoAEliminar, setPedidoAEliminar] = useState<PedidoResumen | null>(
    null,
  );
  const [eliminando, setEliminando] = useState(false);
  const [idsEliminados, setIdsEliminados] = useState<Set<number>>(new Set());

  const [modalEliminarMasivo, setModalEliminarMasivo] = useState(false);

  const esDelivery = (p: PedidoResumen) =>
    p.metodo_envio?.toLowerCase().startsWith("delivery") ?? false;

  function alternarSeleccion(id: number) {
    setSeleccionados((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(id)) nuevo.delete(id);
      else nuevo.add(id);
      return nuevo;
    });
  }

  const pedidosFiltrados = useMemo(() => {
    if (!data) return [];
    let resultado = data.filter((p) => !idsEliminados.has(p.id));

    if (busqueda.trim()) {
      const terminoBusqueda = busqueda.toLowerCase().trim();

      resultado = resultado.filter((p) => {
        // Buscar por ID
        const coincideId = p.id?.toString().includes(terminoBusqueda);

        // Buscar por nombre (con validación segura)
        const nombre = (p.contacto_nombre || "").toLowerCase();
        const coincideNombre = nombre.includes(terminoBusqueda);

        // Buscar por apellido (con validación segura)
        const apellido = (p.contacto_apellido || "").toLowerCase();
        const coincideApellido = apellido.includes(terminoBusqueda);

        // Buscar por teléfono (solo números)
        const telefonoLimpio = (p.contacto_telefono || "").replace(
          /[^\d]/g,
          "",
        );
        const busquedaLimpia = terminoBusqueda.replace(/[^\d]/g, "");
        const coincideTelefono =
          busquedaLimpia && telefonoLimpio.includes(busquedaLimpia);

        // Retornar true si coincide con cualquiera de los criterios
        return (
          coincideId || coincideNombre || coincideApellido || coincideTelefono
        );
      });
    }

    // Ordenar por id
    resultado.sort((a, b) => (ordenAscendente ? a.id - b.id : b.id - a.id));

    return resultado;
  }, [data, busqueda, ordenAscendente, idsEliminados]);

  const pedidosSeleccionadosLista = useMemo(
    () => pedidosFiltrados.filter((p) => seleccionados.has(p.id)),
    [pedidosFiltrados, seleccionados],
  );

  const cantidadDeliverySeleccionados = useMemo(
    () => pedidosSeleccionadosLista.filter(esDelivery).length,
    [pedidosSeleccionadosLista],
  );

  const idsVisibles = useMemo(
    () => pedidosFiltrados.map((p) => p.id),
    [pedidosFiltrados],
  );

  const todosSeleccionados =
    idsVisibles.length > 0 && idsVisibles.every((id) => seleccionados.has(id));

  function alternarSeleccionarTodos() {
    setSeleccionados(todosSeleccionados ? new Set() : new Set(idsVisibles));
  }

  async function handleConfirmarEliminar() {
    if (!pedidoAEliminar) return;
    setEliminando(true);
    try {
      await eliminarPedido(pedidoAEliminar.id);
      setIdsEliminados((prev) => new Set(prev).add(pedidoAEliminar.id));
      setSeleccionados((prev) => {
        const nuevo = new Set(prev);
        nuevo.delete(pedidoAEliminar.id);
        return nuevo;
      });
      toast.success(`Pedido #${pedidoAEliminar.id} eliminado`);
      setPedidoAEliminar(null);
    } catch (e) {
      console.error("Error eliminando el pedido:", e);
      toast.error("No se pudo eliminar el pedido");
    } finally {
      setEliminando(false);
    }
  }

  async function handleConfirmarEliminarMasivo() {
    const aEliminar = pedidosSeleccionadosLista;
    if (aEliminar.length === 0) return;

    setEliminando(true);
    try {
      const resultados = await Promise.allSettled(
        aEliminar.map((p) => eliminarPedido(p.id)),
      );

      const idsOk = aEliminar
        .filter((_, i) => resultados[i].status === "fulfilled")
        .map((p) => p.id);
      const fallidos = aEliminar.length - idsOk.length;

      if (idsOk.length > 0) {
        setIdsEliminados((prev) => {
          const nuevo = new Set(prev);
          idsOk.forEach((id) => nuevo.add(id));
          return nuevo;
        });
        setSeleccionados((prev) => {
          const nuevo = new Set(prev);
          idsOk.forEach((id) => nuevo.delete(id));
          return nuevo;
        });
      }

      if (fallidos === 0) {
        toast.success(`${idsOk.length} pedido(s) eliminado(s)`);
      } else if (idsOk.length === 0) {
        toast.error("No se pudo eliminar ningún pedido");
      } else {
        toast.warning(
          `Se eliminaron ${idsOk.length} de ${aEliminar.length}. ${fallidos} fallaron`,
        );
      }
      setModalEliminarMasivo(false);
    } finally {
      setEliminando(false);
    }
  }

  async function handleWhatsApp(p: PedidoResumen) {
    try {
      setEnviandoWA(p.id!);

      const pedido = await fetchPedidoParaWA(p.id!);
      if (!pedido) return;

      openWhatsApp(buildWhatsAppHrefFromPedido(pedido));
    } catch (e) {
      console.error("No se pudo abrir WhatsApp:", e);
    } finally {
      setEnviandoWA(null);
    }
  }

  async function handleDescargarSeleccionados() {
    if (pedidosSeleccionadosLista.length === 0) return;
    setDescargandoZip(true);
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();

      const delivery = pedidosSeleccionadosLista.filter(esDelivery);
      const retiro = pedidosSeleccionadosLista.filter((p) => !esDelivery(p));

      // Solo se consulta lo que cada tipo necesita
      const [entregasPorPedido, resumenPorPedido] = await Promise.all([
        obtenerDetallesEntregaPorPedidos(delivery.map((p) => p.id)),
        obtenerResumenPorPedidos(retiro.map((p) => p.id)),
      ]);

      const nombreCompleto = (p: PedidoResumen) =>
        `${p.contacto_nombre ?? ""} ${p.contacto_apellido ?? ""}`.trim();

      const agregarComoImagenes = async (
        doc: Awaited<ReturnType<typeof generarPdfEntrega>>,
        nombreBase: string,
      ) => {
        const imagenes = await pdfAImagenes(doc);
        imagenes.forEach((blob, i) => {
          const sufijo = imagenes.length > 1 ? `-p${i + 1}` : "";
          zip.file(`${nombreBase}${sufijo}.png`, blob);
        });
      };

      for (const p of delivery) {
        const entrega = entregasPorPedido.get(p.id);
        const doc = await generarPdfEntrega({
          nombre: nombreCompleto(p),
          telefono: p.contacto_telefono,
          direccion: entrega?.direccion ?? null,
          comuna: entrega?.comuna ?? null,
          calleReferencia: entrega?.calle_referencia ?? null,
          deptoOCasa: entrega?.depto_o_casa ?? null,
          numeroDepto: entrega?.numero_departamento  ?? null,
          observacion: entrega?.observacion ?? null,
          recibePedidoTitular: entrega?.recibe_pedido_titular ?? true,
          receptorNombre: entrega?.receptor_nombre ?? null,
          receptorApellido: entrega?.receptor_apellido ?? null,
          receptorTelefono: entrega?.receptor_telefono ?? null,
        });
        await agregarComoImagenes(doc, `pedido-${p.id}-delivery`);
      }

      for (const p of retiro) {
        const doc = await generarPdfPedido({
          pedidoId: p.id,
          nombre: nombreCompleto(p),
          fechaEntrega: fmtFechaEntrega(p.fecha_entrega ?? p.creado_en),
          horaRetiro: p.hora_retiro,
          metodoEnvio: p.metodo_envio,
          items: resumenPorPedido.get(p.id) ?? [],
        });

        await agregarComoImagenes(doc, `pedido-${p.id}-resumen`);
      }

      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `pedidos-${new Date().toISOString().slice(0, 10)}.zip`;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Error generando el zip de pedidos:", e);
      toast.error("No se pudieron generar las imágenes");
    } finally {
      setDescargandoZip(false);
    }
  }

  async function handleDescargarExcelSeleccionados() {
    if (pedidosSeleccionadosLista.length === 0) return;

    const pedidosDelivery = pedidosSeleccionadosLista.filter(esDelivery);
    const omitidos = pedidosSeleccionadosLista.length - pedidosDelivery.length;

    if (pedidosDelivery.length === 0) {
      toast.info("Ninguno de los pedidos seleccionados es delivery");
      return;
    }

    setDescargandoExcel(true);
    try {
      const entregasPorPedido = await obtenerDetallesEntregaPorPedidos(
        pedidosDelivery.map((p) => p.id),
      );

      const filas = pedidosDelivery.map((p) => {
        const entrega = entregasPorPedido.get(p.id);
        return {
          pedidoId: p.id,
          nombre:
            `${p.contacto_nombre ?? ""} ${p.contacto_apellido ?? ""}`.trim(),
          telefono: p.contacto_telefono,
          direccion: entrega?.direccion ?? null,
          comuna: entrega?.comuna ?? null,
          calleReferencia: entrega?.calle_referencia ?? null,
          deptoOCasa: entrega?.depto_o_casa ?? null,
          numeroDepto: entrega?.numero_departamento ?? null,
          observacion: entrega?.observacion ?? null,
          recibePedidoTitular: entrega?.recibe_pedido_titular ?? true,
          receptorNombre: entrega?.receptor_nombre ?? null,
          receptorApellido: entrega?.receptor_apellido ?? null,
          receptorTelefono: entrega?.receptor_telefono ?? null,
        };
      });

      descargarExcelEntrega(
        filas,
        `pedidos-delivery-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );

      if (omitidos > 0) {
        toast.info(`Se omitieron ${omitidos} pedido(s) sin delivery`);
      }
    } catch (e) {
      console.error("Error generando el Excel de pedidos:", e);
    } finally {
      setDescargandoExcel(false);
    }
  }

  if (cargando) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Loader2 className="w-12 h-12 text-[#6F2521] animate-spin mb-4" />
        <p className="text-gray-600 font-medium">Cargando pedidos...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gradient-to-br from-red-50 to-red-100 border-2 border-red-300 rounded-xl p-6 text-center">
        <div className="w-14 h-14 bg-red-200 rounded-full flex items-center justify-center mx-auto mb-3">
          <span className="text-2xl">⚠️</span>
        </div>
        <p className="text-red-800 font-bold text-lg">
          Error al cargar pedidos
        </p>
        <p className="text-red-600 text-sm mt-2">{error}</p>
      </div>
    );
  }

  // CAMBIO IMPORTANTE: Verificar si NO HAY DATOS EN ABSOLUTO (sin buscar)
  const noHayDatosIniciales = !data || data.length === 0;

  if (noHayDatosIniciales) {
    return (
      <div className="bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200 rounded-xl p-12 text-center">
        <div className="w-20 h-20 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-4">
          <Package className="w-10 h-10 text-gray-500" />
        </div>
        <p className="text-gray-700 font-bold text-xl mb-2">
          No hay pedidos registrados
        </p>
        <p className="text-gray-500">
          Los pedidos aparecerán aquí cuando los clientes realicen solicitudes.
        </p>
      </div>
    );
  }

  // Si llegamos aquí, HAY datos pero pueden estar filtrados
  const noHayResultados = pedidosFiltrados.length === 0;

  return (
    <div className="space-y-6">
      {/* Toolbar - SIEMPRE SE MUESTRA */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por ID, nombre, apellido o teléfono…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-11 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#6F2521] focus:outline-none focus:ring-2 focus:ring-[#6F2521]/20 transition-all"
          />
          {busqueda && (
            <button
              onClick={() => setBusqueda("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              ✕
            </button>
          )}
        </div>

        <button
          onClick={() => setOrdenAscendente((v) => !v)}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-gray-200 rounded-xl hover:border-[#6F2521] hover:bg-pink-50 transition-all font-semibold text-gray-700 hover:text-[#6F2521]"
        >
          <ArrowUpDown className="w-5 h-5" />
          {ordenAscendente ? "Más antiguos primero" : "Más recientes primero"}
        </button>

        <button
          onClick={handleDescargarSeleccionados}
          disabled={pedidosSeleccionadosLista.length === 0 || descargandoZip}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-[#6F2521] text-white rounded-xl hover:bg-[#5a1e1a] transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {descargandoZip ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Download className="w-5 h-5" />
          )}
          Descargar{" "}
          {pedidosSeleccionadosLista.length > 0
            ? `(${pedidosSeleccionadosLista.length})`
            : ""}
        </button>

        <button
          onClick={handleDescargarExcelSeleccionados}
          disabled={cantidadDeliverySeleccionados === 0 || descargandoExcel}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {descargandoExcel ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <FileSpreadsheet className="w-5 h-5" />
          )}
          Excel{" "}
          {cantidadDeliverySeleccionados > 0
            ? `(${cantidadDeliverySeleccionados})`
            : ""}
        </button>

        <button
          onClick={() => setModalEliminarMasivo(true)}
          disabled={pedidosSeleccionadosLista.length === 0 || eliminando}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Trash2 className="w-5 h-5" />
          Eliminar{" "}
          {pedidosSeleccionadosLista.length > 0
            ? `(${pedidosSeleccionadosLista.length})`
            : ""}
        </button>
      </div>

      {/* Mensaje cuando NO HAY RESULTADOS de la búsqueda */}
      {noHayResultados && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-8 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-200 to-orange-300 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-amber-700" />
          </div>
          <p className="text-amber-900 font-bold text-lg mb-2">
            No se encontraron resultados
          </p>
          <p className="text-amber-700 mb-4">
            No hay pedidos que coincidan con "
            <span className="font-semibold">{busqueda}</span>"
          </p>
          <button
            onClick={() => setBusqueda("")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors font-semibold"
          >
            Limpiar búsqueda
          </button>
        </div>
      )}

      {/* Cards (mobile) - SOLO SI HAY RESULTADOS */}
      {!noHayResultados && (
        <div className="lg:hidden space-y-4">
          {pedidosFiltrados.map((p) => (
            <div
              key={p.id}
              className="bg-gradient-to-br from-white to-pink-50 border-2 border-gray-200 rounded-xl p-5 shadow-md"
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200">
                <Link
                  to={`/admin/pedido/${p.id}`}
                  className="inline-flex items-center gap-2 text-[#6F2521] font-bold text-lg"
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-[#6F2521] to-[#8B3330] rounded-lg flex items-center justify-center">
                    <FileText className="w-4 h-4 text-white" />
                  </div>
                  Pedido #{p.id}
                </Link>
                <div className="flex items-center gap-3">
                  <BadgeEstado estado={p.estado} />
                  <button
                    type="button"
                    onClick={() => setPedidoAEliminar(p)}
                    title="Eliminar pedido"
                    className="text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                  <button type="button" onClick={() => alternarSeleccion(p.id)}>
                    {seleccionados.has(p.id) ? (
                      <CheckSquare className="w-5 h-5 text-[#6F2521]" />
                    ) : (
                      <Square className="w-5 h-5 text-gray-400" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500 font-medium mb-0.5">
                      Fecha de entrega
                    </p>
                    <p className="text-sm text-gray-900 font-semibold">
                      {fmtFechaEntrega(p.fecha_entrega ?? p.creado_en)}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500 font-medium mb-0.5">
                      Cliente
                    </p>
                    <p className="text-sm text-gray-900 font-semibold">
                      {p.contacto_nombre ?? "—"} {p.contacto_apellido ?? "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Phone className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500 font-medium mb-0.5">
                      Teléfono
                    </p>
                    {p.contacto_telefono ? (
                      <button
                        type="button"
                        onClick={() => handleWhatsApp(p)}
                        disabled={enviandoWA === p.id}
                        className="text-sm text-[#6F2521] font-semibold hover:underline disabled:opacity-60"
                      >
                        {enviandoWA === p.id
                          ? "Abriendo WhatsApp…"
                          : p.contacto_telefono}
                      </button>
                    ) : (
                      <p className="text-sm text-gray-400">—</p>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500 font-medium mb-0.5">
                      Hora de retiro
                    </p>
                    <p className="text-sm text-gray-900 font-semibold">
                      {p.hora_retiro ?? "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Truck className="w-4 h-4 text-teal-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500 font-medium mb-0.5">
                      Entrega
                    </p>
                    <p className="text-sm text-gray-900 font-semibold">
                      {p.metodo_envio ?? "—"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-200">
                <Link
                  to={`/admin/pedido/${p.id}`}
                  className="block w-full bg-gradient-to-r from-[#6F2521] to-[#8B3330] text-white text-center py-2.5 rounded-lg font-semibold"
                >
                  Ver detalles completos
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tabla (desktop) - SOLO SI HAY RESULTADOS */}
      {!noHayResultados && (
        <div className="hidden lg:block overflow-hidden rounded-xl border-2 border-gray-200 shadow-lg">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-gray-50 to-purple-50">
                <tr>
                  <th className="px-4 py-4">
                    <button
                      type="button"
                      onClick={alternarSeleccionarTodos}
                      disabled={idsVisibles.length === 0}
                      title="Seleccionar todos los visibles"
                    >
                      {todosSeleccionados ? (
                        <CheckSquare className="w-5 h-5 text-[#6F2521]" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-400" />
                      )}
                    </button>
                  </th>

                  <th className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#6F2521]" />
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Nro Pedido
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-purple-600" />
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Fecha Entrega
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Nombre
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Apellido
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-green-600" />
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Teléfono
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-orange-500" />
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Estado
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-teal-600" />
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Entrega
                      </span>
                    </div>
                  </th>
                  <th className="px-6 py-4 text-left">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-indigo-500" />
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Hora retiro
                      </span>
                    </div>
                  </th>
                  <th className="px-4 py-4"></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {pedidosFiltrados.map((p, i) => (
                  <tr
                    key={p.id}
                    className={`transition-all duration-200 hover:bg-gradient-to-r hover:from-pink-50 hover:to-purple-50 ${
                      i % 2 === 0 ? "bg-white" : "bg-gray-50"
                    }`}
                  >
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => alternarSeleccion(p.id)}
                      >
                        {seleccionados.has(p.id) ? (
                          <CheckSquare className="w-5 h-5 text-[#6F2521]" />
                        ) : (
                          <Square className="w-5 h-5 text-gray-400" />
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        to={`/admin/pedido/${p.id}`}
                        className="inline-flex items-center gap-2 text-[#6F2521] font-bold hover:text-[#8B3330]"
                      >
                        <div className="w-8 h-8 bg-gradient-to-br from-[#6F2521] to-[#8B3330] rounded-lg flex items-center justify-center">
                          <FileText className="w-4 h-4 text-white" />
                        </div>
                        <span className="underline-offset-2 hover:underline">
                          #{p.id}
                        </span>
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700 font-medium">
                        {fmtFechaEntrega(p.fecha_entrega ?? p.creado_en)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900 font-semibold">
                        {p.contacto_nombre ?? "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900 font-semibold">
                        {p.contacto_apellido ?? "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {p.contacto_telefono ? (
                        <button
                          type="button"
                          onClick={() => handleWhatsApp(p)}
                          disabled={enviandoWA === p.id}
                          className="inline-flex items-center gap-2 text-[#6F2521] font-semibold hover:text-[#8B3330] underline underline-offset-2 disabled:opacity-60"
                        >
                          <Phone className="w-4 h-4" />
                          {enviandoWA === p.id
                            ? "Abriendo WhatsApp…"
                            : p.contacto_telefono}
                        </button>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <BadgeEstado estado={p.estado} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700 font-medium">
                        {p.metodo_envio ?? "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700 font-medium">
                        {p.hora_retiro ?? "—"}
                      </span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => setPedidoAEliminar(p)}
                        title="Eliminar pedido"
                        className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {pedidoAEliminar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => !eliminando && setPedidoAEliminar(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-7 h-7 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 text-center mb-2">
              ¿Eliminar pedido #{pedidoAEliminar.id}?
            </h3>
            <p className="text-gray-600 text-center text-sm mb-6">
              Se eliminará el pedido de{" "}
              <span className="font-semibold">
                {`${pedidoAEliminar.contacto_nombre ?? ""} ${pedidoAEliminar.contacto_apellido ?? ""}`.trim() ||
                  "este cliente"}
              </span>
              . Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setPedidoAEliminar(null)}
                disabled={eliminando}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarEliminar}
                disabled={eliminando}
                className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {eliminando && <Loader2 className="w-5 h-5 animate-spin" />}
                {eliminando ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
      {modalEliminarMasivo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => !eliminando && setModalEliminarMasivo(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-7 h-7 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 text-center mb-2">
              ¿Eliminar {pedidosSeleccionadosLista.length} pedido(s)?
            </h3>
            <p className="text-gray-600 text-center text-sm mb-4">
              Se eliminarán los siguientes pedidos. Esta acción no se puede
              deshacer.
            </p>

            <ul className="max-h-60 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl mb-6">
              {pedidosSeleccionadosLista.map((p) => (
                <li key={p.id} className="px-4 py-2 text-sm text-gray-700">
                  <span className="font-bold text-[#6F2521]">#{p.id}</span>{" "}
                  {`${p.contacto_nombre ?? ""} ${p.contacto_apellido ?? ""}`.trim() ||
                    "Sin nombre"}
                </li>
              ))}
            </ul>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setModalEliminarMasivo(false)}
                disabled={eliminando}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 transition-all disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarEliminarMasivo}
                disabled={eliminando}
                className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {eliminando && <Loader2 className="w-5 h-5 animate-spin" />}
                {eliminando ? "Eliminando..." : "Eliminar todos"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
