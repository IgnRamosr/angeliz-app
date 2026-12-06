import { useEffect, useId, useState } from "react";
import { listarPedidosUsuario } from "../hooks/useOrders";
import type {
  PedidoConItems,
  EstadoPedido,
} from "../assets/types-interfaces/types";
import {
  Package,
  Calendar,
  Cake,
  Users,
  Truck,
  Clock,
  ChevronDown,
  ChevronUp,
  Cookie,
  ImageIcon,
  X,
  Stars,
  Star,
  Gift,
} from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import { useUserRole } from "../hooks/useUserProfile";
import { formatearFechaHoraCorta } from "../utils/fechas";
import { importarImagenReferenciaPorRuta } from "../hooks/useUploadImageSupabase";
import { createPortal } from "react-dom";
import { esTemporadaNavidena } from "../utils/temaNavidad";
import { AceboNavidad } from "../componentes/ModuloCliente/AceboNavidad";
import { formatearPrecio } from "../componentes/ModuloCliente/FormularioNavidad";

const CONFIG_ESTADO: Record<
  EstadoPedido,
  { label: string; clases: string; dot: string }
> = {
  "En revisión": {
    label: "En revisión",
    clases: "bg-gray-100 text-gray-600",
    dot: "bg-gray-400",
  },
  Contactado: {
    label: "Contactado",
    clases: "bg-blue-100 text-blue-700",
    dot: "bg-blue-500",
  },
  Confirmado: {
    label: "Confirmado",
    clases: "bg-yellow-100 text-yellow-700",
    dot: "bg-yellow-500",
  },
  "En camino": {
    label: "En camino",
    clases: "bg-purple-100 text-purple-700",
    dot: "bg-purple-500",
  },
  Entregado: {
    label: "Entregado",
    clases: "bg-green-100 text-green-700",
    dot: "bg-green-500",
  },
  Cancelado: {
    label: "Cancelado",
    clases: "bg-red-100 text-red-700",
    dot: "bg-red-500",
  },
};

const BadgeEstado = ({ estado }: { estado: EstadoPedido | null }) => {
  if (!estado) return null;
  const { label, clases, dot } =
    CONFIG_ESTADO[estado] ?? CONFIG_ESTADO["En revisión"];
  return (
    <span
      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${clases}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
};

const GuirnaldaColgante = () => {
  const id = useId().replace(/:/g, "");
  const patron = `guirnalda-${id}`;
  return (
    <div className="relative h-0 z-10 pointer-events-none" aria-hidden="true">
      <svg width="100%" height="30" className="absolute top-0 left-0">
        <defs>
          <pattern
            id={patron}
            width="100"
            height="30"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 12Q25 0 50 12T100 12"
              fill="none"
              stroke="#1F4A3A"
              strokeWidth="1.6"
            />
            <circle cx="0" cy="12" r="5" fill="#B0305C" />
            <circle cx="25" cy="6" r="4.5" fill="#D8B24A" />
            <circle cx="50" cy="12" r="5" fill="#1F7A52" />
            <circle cx="75" cy="18" r="4.5" fill="#D8B24A" />
          </pattern>
        </defs>
        <rect width="100%" height="30" fill={`url(#${patron})`} />
      </svg>
    </div>
  );
};

const DatoPedido = ({
  icono,
  etiqueta,
  valor,
}: {
  icono: React.ReactNode;
  etiqueta: string;
  valor: string;
}) => (
  <div className="flex items-center gap-2.5 min-w-0">
    <span className="flex-shrink-0 w-9 h-9 rounded-full bg-[#FFE4EC] text-[#C2185B] flex items-center justify-center">
      {icono}
    </span>
    <div className="min-w-0">
      <p className="text-[11px] font-bold tracking-wider text-gray-500">
        {etiqueta}
      </p>
      <p className="text-sm font-medium text-gray-800 break-words">{valor}</p>
    </div>
  </div>
);

const CabeceraPedidoNavidad = ({
  pedido,
  isOpen,
  onToggle,
}: {
  pedido: PedidoConItems;
  isOpen: boolean;
  onToggle: () => void;
}) => {
  const n = pedido.items_pedido.length;
  return (
    <button onClick={onToggle} className="w-full text-left rounded-t-3xl">
      {/* Franja verde */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 rounded-t-[22px] bg-[#1F4A3A] bg-[radial-gradient(rgba(255,255,255,0.16)_1.4px,transparent_1.6px)] bg-[length:34px_34px]">
        <div
          className={`flex items-center gap-2.5 flex-wrap ${isOpen ? "sm:ml-11" : ""}`}
        >
          <span className="flex items-center gap-2 text-white font-extrabold text-lg">
            <Star className="w-3.5 h-3.5 fill-[#D8B24A] text-[#D8B24A]" />
            Pedido #{pedido.id}
          </span>
          <BadgeEstado estado={pedido.estado} />
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white">
            <Cake className="w-3.5 h-3.5" />
            {n} {n === 1 ? "producto" : "productos"}
          </span>
        </div>
        <span
          className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${isOpen ? "bg-[#D8B24A] text-[#3B2A00]" : "bg-white/15 text-white"}`}
        >
          {isOpen ? (
            <ChevronUp className="w-5 h-5" />
          ) : (
            <ChevronDown className="w-5 h-5" />
          )}
        </span>
      </div>

      <GuirnaldaColgante />

      {/* Datos del pedido */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 px-4 sm:px-6 pt-9 pb-4">
        <DatoPedido
          icono={<Clock className="w-4 h-4" />}
          etiqueta="SOLICITADO"
          valor={formatearFechaHoraCorta(pedido.fecha_solicitud)}
        />
        {pedido.fecha_entrega && (
          <DatoPedido
            icono={<Calendar className="w-4 h-4" />}
            etiqueta="ENTREGA"
            valor={new Date(pedido.fecha_entrega).toLocaleDateString("es-CL")}
          />
        )}
        {pedido.metodo_envio && (
          <DatoPedido
            icono={<Truck className="w-4 h-4" />}
            etiqueta="ENVÍO"
            valor={`${pedido.metodo_envio}${pedido.hora_retiro ? ` (${pedido.hora_retiro})` : ""}`}
          />
        )}
      </div>

      {/* Pie: solo cuando está cerrado */}
      {!isOpen && (
        <div className="mx-4 sm:mx-6 border-t-2 border-dashed border-[#E6D3A0] py-3.5 flex items-center justify-center gap-1.5 text-sm font-semibold text-[#C2185B]">
          <ChevronDown className="w-4 h-4" />
          Ver detalle de los productos
        </div>
      )}
    </button>
  );
};

// ── Modal de imagen ──────────────────────────────────────────────────────────

const ModalImagen = ({
  url,
  onCerrar,
}: {
  url: string;
  onCerrar: () => void;
}) =>
  createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onCerrar}
    >
      <div
        className="relative w-full max-w-lg sm:max-w-xl md:max-w-2xl bg-white rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onCerrar}
          className="absolute top-3 right-3 z-10 bg-white/90 hover:bg-white rounded-full p-1.5 shadow-md transition-all hover:scale-110"
        >
          <X className="w-5 h-5 text-gray-700" />
        </button>
        <img
          src={url}
          alt="Imagen de referencia"
          className="w-full h-auto max-h-[75vh] object-contain p-2"
        />
      </div>
    </div>,
    document.body,
  );

// ── Botón ver imagen ─────────────────────────────────────────────────────────
const BotonVerImagen = ({ ruta, bucket }: { ruta: string; bucket: string }) => {
  const [urlModal, setUrlModal] = useState<string | null>(null);

  const abrirImagen = () => {
    const url = importarImagenReferenciaPorRuta(ruta, bucket);
    setUrlModal(url);
  };

  const navidad = esTemporadaNavidena();

  return (
    <>
      <button
        onClick={abrirImagen}
        className={`flex items-center gap-2 mt-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
          navidad
            ? "bg-[#EAF3EE] hover:bg-[#D9EBE0] text-[#1F4A3A]"
            : "bg-purple-50 hover:bg-purple-100 text-purple-700"
        }`}
      >
        <ImageIcon className="w-4 h-4" />
        Ver imagen de referencia
      </button>

      {urlModal && (
        <ModalImagen url={urlModal} onCerrar={() => setUrlModal(null)} />
      )}
    </>
  );
};

// ── Subcomponente: detalle de minicake ──────────────────────────────────────────

const DetalleMiniCake = ({
  fm,
  nombre,
}: {
  fm: NonNullable<any>;
  nombre: string;
}) => {
  const rows = [
    {
      icon: <Cake className="w-4 h-4 text-pink-600" />,
      bg: "bg-pink-100",
      label: "Sabor",
      value: fm.sabor_nombre?.nombre ?? "—",
    },
  ];

  return (
    <>
      <DetalleGrid rows={rows} />
      {fm.detalle && (
        <div className="bg-white rounded-lg p-3 shadow-sm mt-2">
          <span className="font-semibold text-gray-700 text-xs sm:text-sm block mb-1">
            Detalle
          </span>
          <p className="text-gray-600 text-sm whitespace-pre-wrap">
            {fm.detalle}
          </p>
        </div>
      )}
      {(nombre.toLowerCase().includes("crea") ||
        nombre.toLowerCase().includes("minicake")) &&
        fm.ruta_imagen_referencia && (
          <BotonVerImagen ruta={fm.ruta_imagen_referencia} bucket="minicake" />
        )}
    </>
  );
};
// ── Subcomponente: detalle de torta ──────────────────────────────────────────
const DetalleTorta = ({
  ft,
  nombre,
  mostrarTamano = true,
  bucket = "torta",
}: {
  ft: NonNullable<any>;
  nombre: string;
  mostrarTamano?: boolean;
  bucket?: string;
}) => {
  const navidad = esTemporadaNavidena();
  const rows = [
    ...(mostrarTamano
      ? [
          {
            icon: (
              <Users
                className={`w-4 h-4 ${navidad ? "text-[#1F4A3A]" : "text-purple-600"}`}
              />
            ),
            bg: navidad ? "bg-[#EAF3EE]" : "bg-purple-100",
            label: "Personas",
            value: ft.tamano?.tamano ?? "—",
          },
        ]
      : []),
    {
      icon: <Cake className="w-4 h-4 text-pink-600" />,
      bg: "bg-pink-100",
      label: "Sabor",
      value: ft.sabor_nombre?.nombre ?? "—",
    },
    {
      icon: <Stars className="w-4 h-4 text-amber-600" />,
      bg: "bg-amber-100",
      label: "Nombre/edad",
      value:
        ft.agregar_nombre_edad == null
          ? "—"
          : ft.agregar_nombre_edad
            ? "Sí"
            : "No",
    },
  ];

  return (
    <>
      <DetalleGrid rows={rows} />
      {ft.detalle && (
        <div className="bg-white rounded-lg p-3 shadow-sm mt-2">
          <span className="font-semibold text-gray-700 text-xs sm:text-sm block mb-1">
            Detalle
          </span>
          <p className="text-gray-600 text-sm whitespace-pre-wrap">
            {ft.detalle}
          </p>
        </div>
      )}
      {(nombre.toLowerCase().includes("crea") ||
        nombre.toLowerCase().includes("minicake")) &&
        ft.ruta_imagen_referencia && (
          <BotonVerImagen ruta={ft.ruta_imagen_referencia} bucket={bucket} />
        )}
    </>
  );
};

// ── Subcomponente: detalle de galletas ───────────────────────────────────────
const DetalleGalletas = ({
  fg,
  nombre,
}: {
  fg: NonNullable<any>;
  nombre: string;
}) => {
  const rows = [
    {
      icon: <Cookie className="w-4 h-4 text-yellow-600" />,
      bg: "bg-yellow-100",
      label: "Cantidad",
      value: fg.cantidad ?? "—",
    },
  ];

  return (
    <>
      <DetalleGrid rows={rows} />
      {fg.detalle && (
        <div className="bg-white rounded-lg p-3 shadow-sm mt-2">
          <span className="font-semibold text-gray-700 text-xs sm:text-sm block mb-1">
            Detalle
          </span>
          <p className="text-gray-600 text-sm whitespace-pre-wrap">
            {fg.detalle}
          </p>
        </div>
      )}
      {nombre.toLowerCase().includes("crea") && fg.ruta_imagen_referencia && (
        <BotonVerImagen ruta={fg.ruta_imagen_referencia} bucket="galletas" />
      )}
    </>
  );
};

// ── Subcomponente: detalle de productos navideños ───────────────────────────────────────

const DetalleNavidad = ({
  fn,
  subtotal,
}: {
  fn: NonNullable<any>;
  subtotal?: number;
}) => {
  const selecciones: {
    opcion_id: string | number;
    nombre: string;
    cantidad: number;
  }[] = fn.selecciones ?? [];

  return (
    <>
      <DetalleGrid
        rows={[
          {
            icon: <Gift className="w-4 h-4 text-[#B0305C]" />,
            bg: "bg-[#FFE4EC]",
            label: "Cantidad",
            value: fn.cantidad ?? "—",
          },
        ]}
      />

      {selecciones.length > 0 && (
        <ul className="mt-2 rounded-lg bg-white p-3 shadow-sm divide-y divide-dashed divide-[#E6D3A0]">
          {selecciones.map((sel) => (
            <li
              key={sel.opcion_id}
              className="flex justify-between gap-3 py-1.5 text-sm text-gray-700"
            >
              <span className="break-words">{sel.nombre}</span>
              <b className="text-[#1F4A3A]">x{sel.cantidad}</b>
            </li>
          ))}
        </ul>
      )}

      {!!subtotal && subtotal > 0 && (
        <div className="mt-2 flex items-baseline justify-between gap-3 rounded-lg bg-white p-3 shadow-sm">
          <span className="text-xs font-bold tracking-wider text-gray-500">
            SUBTOTAL
          </span>
          <span className="text-lg font-extrabold text-[#1F4A3A]">
            {formatearPrecio(subtotal)}
          </span>
        </div>
      )}
    </>
  );
};

// ── Subcomponente genérico: grilla de filas ──────────────────────────────────
type Row = {
  icon: React.ReactNode;
  bg: string;
  label: string;
  value: string | number;
};
const DetalleGrid = ({ rows }: { rows: Row[] }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    {rows.map(({ icon, bg, label, value }) => (
      <div
        key={label}
        className={`bg-white rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow ${
          rows.length === 1 ? "sm:col-span-2" : ""
        }`}
      >
        <div className="flex items-start gap-2">
          <div className={`${bg} p-1.5 rounded-lg flex-shrink-0`}>{icon}</div>
          <div className="min-w-0 flex-1">
            <span className="font-semibold text-gray-700 text-xs sm:text-sm block">
              {label}
            </span>
            <span className="text-gray-600 text-sm sm:text-base break-words">
              {value}
            </span>
          </div>
        </div>
      </div>
    ))}
  </div>
);

// ── Componente principal ─────────────────────────────────────────────────────
export const MisPedidos = () => {
  const [items, setItems] = useState<PedidoConItems[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [pedidosAbiertos, setPedidosAbiertos] = useState<Set<number>>(
    new Set(),
  );
  const redirigir = useNavigate();
  const { esAdmin } = useUserRole();

  const navidad = esTemporadaNavidena();

  const estiloVacio = navidad
    ? {
        titulo: "text-[#1f4a38]",
        texto: "text-[#5b4b4f]",
        izq: "bg-[#b8923a]",
        der: "bg-[#b8923a]",
      }
    : {
        titulo: "text-[#6F2521]",
        texto: "text-gray-600",
        izq: "bg-gradient-to-r from-transparent to-[#6F2521]",
        der: "bg-gradient-to-l from-transparent to-[#6F2521]",
      };

  useEffect(() => {
    (async () => {
      try {
        const data = await listarPedidosUsuario();
        setItems(data);
        if (data.length > 0) setPedidosAbiertos(new Set([data[0].id]));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (esAdmin) return <Navigate to="/admin" />;

  const togglePedido = (id: number) =>
    setPedidosAbiertos((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-pink-500 border-t-transparent" />
          <p className="mt-4 text-gray-600 font-medium">
            Cargando tus pedidos...
          </p>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="bg-white rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6 shadow-lg">
            <Package className="w-12 h-12 text-[#6F2521]" />
          </div>
          {navidad && (
            <span className="block mb-2 text-xl text-[#b8923a]">✦</span>
          )}
          <div className="flex items-center justify-center gap-3 mb-3">
            <div
              className={`hidden sm:block h-[2px] w-12 ${estiloVacio.izq}`}
            />
            <h2
              className={`text-2xl sm:text-3xl font-bold ${estiloVacio.titulo}`}
            >
              No tienes pedidos aún
            </h2>
            <div
              className={`hidden sm:block h-[2px] w-12 ${estiloVacio.der}`}
            />
          </div>

          <p className={`mb-6 max-w-md mx-auto ${estiloVacio.texto}`}>
            ¡Realiza tu primer pedido de deliciosas tortas y galletas!
          </p>
          <button
            onClick={() => redirigir("/")}
            className={`text-white px-8 py-3 rounded-full font-semibold hover:shadow-lg hover:cursor-pointer transition-all duration-300 transform hover:-translate-y-1 ${
              navidad
                ? "bg-[#6F2521] hover:bg-[#C9A742]"
                : "bg-gradient-to-r from-pink-500 to-purple-500"
            }`}
          >
            Explorar productos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
            <Package
              className={`w-8 h-8 ${navidad ? "text-[#8E2C4A]" : "text-pink-500"}`}
            />
            Mis Pedidos
          </h1>
          <p className="text-gray-600">
            Historial de tus {items.length}{" "}
            {items.length === 1 ? "pedido" : "pedidos"}
          </p>
          {navidad && (
            <div className="flex items-center gap-2.5 mt-3.5">
              <span className="w-12 h-0.5 bg-[#D8B24A]" />
              <Star className="w-3.5 h-3.5 fill-[#D8B24A] text-[#D8B24A]" />
              <span className="w-12 h-0.5 bg-[#D8B24A]" />
            </div>
          )}
        </div>

        <div className="space-y-4">
          {items.map((pedido) => {
            const subtotalItems = pedido.items_pedido.reduce(
              (suma, it) => suma + ((it as any).subtotal ?? 0),
              0,
            );
            const envio = pedido.costo_envio ?? 0;
            const totalConEnvio = subtotalItems + envio;
            const isOpen = pedidosAbiertos.has(pedido.id);

            return (
              <div
                key={pedido.id}
                className={
                  navidad
                    ? `relative bg-white rounded-3xl shadow-md hover:shadow-xl transition-all duration-300 border-2 ${isOpen ? "border-[#F6C9D8]" : "border-transparent hover:border-[#F6C9D8]"}`
                    : "bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border-2 border-transparent hover:border-pink-200"
                }
              >
                {navidad && isOpen && (
                  <AceboNavidad className="absolute -top-7 -left-3.5 z-20 pointer-events-none" />
                )}

                {navidad ? (
                  <CabeceraPedidoNavidad
                    pedido={pedido}
                    isOpen={isOpen}
                    onToggle={() => togglePedido(pedido.id)}
                  />
                ) : (
                  /* Header del pedido */
                  <button
                    onClick={() => togglePedido(pedido.id)}
                    className="w-full p-4 sm:p-6 text-left hover:bg-gradient-to-r hover:from-pink-50/50 hover:to-purple-50/50 transition-all duration-200"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-3 flex-wrap">
                          <div className="bg-gradient-to-br from-pink-500 to-purple-500 text-white px-4 py-1.5 rounded-full text-sm font-bold shadow-md">
                            Pedido #{pedido.id}
                          </div>
                          <BadgeEstado estado={pedido.estado} />
                          <div
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${isOpen ? "bg-pink-100 text-pink-700" : "bg-gray-100 text-gray-600"}`}
                          >
                            <Cake className="w-3.5 h-3.5" />
                            {pedido.items_pedido.length}{" "}
                            {pedido.items_pedido.length === 1
                              ? "producto"
                              : "productos"}
                          </div>
                        </div>
                        <div className="flex items-start gap-2 text-sm text-gray-600">
                          <Clock className="w-4 h-4 text-purple-500 flex-shrink-0 mt-0.5" />
                          <div className="flex flex-col sm:flex-row sm:items-center gap-1">
                            <span className="font-semibold">Solicitado:</span>
                            <span className="text-gray-700">
                              {formatearFechaHoraCorta(pedido.fecha_solicitud)}
                            </span>
                          </div>
                        </div>
                        {pedido.fecha_entrega && (
                          <div className="flex items-start gap-2 text-sm text-gray-600">
                            <Calendar className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                            <span>
                              <strong>Entrega:</strong>{" "}
                              {new Date(
                                pedido.fecha_entrega,
                              ).toLocaleDateString("es-CL")}
                            </span>
                          </div>
                        )}
                        {pedido.metodo_envio && (
                          <div className="flex items-start gap-2 text-sm text-gray-600">
                            <Truck className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                            <span>
                              <strong>Opción de entrega:</strong>{" "}
                              {pedido.metodo_envio}
                              {pedido.hora_retiro
                                ? ` (${pedido.hora_retiro})`
                                : ""}
                            </span>
                          </div>
                        )}
                      </div>
                      <div
                        className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${isOpen ? "bg-gradient-to-br from-pink-500 to-purple-500 text-white shadow-lg" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
                      >
                        {isOpen ? (
                          <ChevronUp className="w-5 h-5" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </div>
                    </div>
                  </button>
                )}

                {/* Contenido expandible */}
                <div
                  className={`transition-all duration-300 ease-in-out overflow-hidden ${isOpen ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0"}`}
                >
                  <div className="px-4 sm:px-6 pb-6 pt-2">
                    <div
                      className={`border-t-2 border-dashed pt-4 space-y-4 ${navidad ? "border-[#E6D3A0]" : "border-gray-200"}`}
                    >
                      {pedido.items_pedido.map((it, index) => {
                        const ft = (it.formulario_torta as any) ?? null;
                        const fg = (it.formulario_galletas as any) ?? null;
                        const fm = (it.formulario_minicake as any) ?? null;
                        const fn = (it.formulario_navidad as any) ?? null;

                        const esGalleta = fg !== null;
                        const esMiniCake = fm !== null;
                        const esNavidad = fn !== null;
                        const nombre = it.nombre?.nombre ?? "Sin nombre";
                        const Icon = esNavidad
                          ? Gift
                          : esGalleta
                            ? Cookie
                            : Cake;

                        return (
                          <div
                            key={it.id}
                            className={`rounded-xl p-4 sm:p-5 border-2 transition-all duration-200 hover:shadow-md ${
                              navidad
                                ? "bg-[#FFF5F8] border-[#F6C9D8] hover:border-[#E873A5]"
                                : "bg-gradient-to-br from-pink-50/50 to-purple-50/50 border-pink-100 hover:border-pink-300"
                            }`}
                            style={{
                              animation: isOpen
                                ? `slideIn 0.3s ease-out ${index * 0.1}s both`
                                : "none",
                            }}
                          >
                            {/* Header del producto */}
                            <div className="flex items-start justify-between mb-4">
                              <h4 className="font-bold text-gray-800 text-base sm:text-lg flex items-center gap-2 flex-1">
                                <div
                                  className={`p-1.5 rounded-lg ${navidad ? "bg-[#1F4A3A]" : "bg-gradient-to-br from-pink-500 to-purple-500"}`}
                                >
                                  <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                                </div>
                                <span className="break-words">{nombre}</span>
                              </h4>
                              <div className="flex items-center gap-2 ml-2 flex-shrink-0">
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                    esNavidad
                                      ? "bg-[#EAF3EE] text-[#1F4A3A]"
                                      : esGalleta
                                        ? "bg-yellow-100 text-yellow-700"
                                        : esMiniCake
                                          ? navidad
                                            ? "bg-[#EAF3EE] text-[#1F4A3A]"
                                            : "bg-purple-100 text-purple-700"
                                          : "bg-pink-100 text-pink-700"
                                  }`}
                                >
                                  {esNavidad
                                    ? "Navidad"
                                    : esGalleta
                                      ? "Galletas"
                                      : esMiniCake
                                        ? "Mini cake"
                                        : "Torta"}
                                </span>
                                <div className="bg-white px-3 py-1 rounded-full text-xs font-semibold text-purple-600 shadow-sm">
                                  #{index + 1}
                                </div>
                              </div>
                            </div>

                            {/* Detalles según tipo */}
                            {esNavidad ? (
                              <DetalleNavidad
                                fn={fn}
                                subtotal={(it as any).subtotal}
                              />
                            ) : esGalleta ? (
                              <DetalleGalletas fg={fg} nombre={nombre} />
                            ) : esMiniCake ? (
                              <DetalleMiniCake fm={fm} nombre={nombre} />
                            ) : (
                              ft && (
                                <DetalleTorta
                                  ft={ft}
                                  nombre={nombre}
                                  mostrarTamano={true}
                                />
                              )
                            )}
                          </div>
                        );
                      })}
                      {totalConEnvio > 0 && (
                        <div className="rounded-xl border-2 border-[#D8B24A] bg-[#1F4A3A] px-5 py-4 text-white space-y-2">
                          {envio > 0 && (
                            <>
                              <div className="flex justify-between gap-3 text-sm text-[#E8F1EC]">
                                <span>Subtotal</span>
                                <span className="font-semibold">
                                  {formatearPrecio(subtotalItems)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-3 text-sm text-[#E8F1EC]">
                                <span>Envío</span>
                                <span className="font-semibold">
                                  {formatearPrecio(envio)}
                                </span>
                              </div>
                            </>
                          )}
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-sm font-bold tracking-widest text-[#D8B24A]">
                              TOTAL
                            </span>
                            <span className="text-2xl font-extrabold">
                              {formatearPrecio(totalConEnvio)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(-10px); }
          to   { opacity: 1; transform: translateY(0);     }
        }
      `}</style>
    </div>
  );
};
