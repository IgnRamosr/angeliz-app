import { useEffect, useState } from "react";
import { useCartFunctions } from "../hooks/useCartFunctions";
import type {
  CarritoItem,
  UID,
  DatosEntregaDelivery,
} from "../assets/types-interfaces/types";
import { useNavigate } from "react-router-dom";
import { useCart } from "../componentes/Navegacion/useCart";
import { generaSolicitud } from "../hooks/useCheckoutFunction";
import { toast } from "react-toastify";
import {
  Cake,
  Edit3,
  ShoppingBag,
  Trash2,
  Users,
  Stars,
  ChevronDown,
  ChevronUp,
  Package,
  Info,
} from "lucide-react";

import { useRef } from "react";
import FormularioContacto, {
  type FormularioContactoRef,
} from "../componentes/ModuloCliente/FormularioContacto";
import { supabase } from "../supabase/supabaseClient";
import type {
  datosFormContacto,
  FormularioDireccionEntregaRef,
} from "../assets/types-interfaces/interfaces";
import {
  eliminarImagenReferenciaSupabase,
  importarImagenReferenciaPorRuta,
} from "../hooks/useUploadImageSupabase";
import FechaEntregaPicker from "../componentes/ModuloCliente/FechaEntregaPicker";
import { toLocalISODate } from "../utils/fechas";
import { FormularioDireccionEntrega } from "../componentes/ModuloCliente/FormularioDireccionEntrega";
import { esTemporadaNavidena } from "../utils/temaNavidad";
import { AceboNavidad } from "../componentes/ModuloCliente/AceboNavidad";
import { ResumenPedidoNavidad } from "../componentes/ModuloCliente/ResumenPedido";
import {
  formatearPrecio,
  obtenerUnidadVenta,
} from "../componentes/ModuloCliente/FormularioNavidad";
import {
  METODOS_ENVIO,
  obtenerMetodo,
  obtenerRangoHorario,
  fechaPermitida,
  HORAS_DIA,
  horaDisponible,
  ANTICIPACION_MIN,
  esHoy,
  obtenerReglaFecha,
  metodoDisponibleEnFecha,
  calcularCostoEnvio,
} from "../utils/MetodoEnvio";
import { useDiasBloqueados } from "../hooks/useDisponibility";
import {
  parsearMensajeWhatsapp,
  type DatosWhatsapp,
  normalizar,
  parsearFecha,
} from "../utils/parsearMensajeWhatsapp";

const buscarMetodo = (texto: string) => {
  const t = normalizar(texto);
  if (!t) return undefined;

  const exacto = METODOS_ENVIO.find((m) => normalizar(m.label) === t);
  if (exacto) return exacto;

  const parciales = METODOS_ENVIO.filter((m) => {
    const l = normalizar(m.label);
    return l.includes(t) || t.includes(l);
  });
  return parciales.length === 1 ? parciales[0] : undefined;
};

export const CarritoDeCompras = () => {
  const {
    listarProductosCarrito,
    eliminarProductoCarrito,
    vaciarProductosCarrito,
  } = useCartFunctions();
  const [items, setItems] = useState<CarritoItem[]>([]);
  const [sesion, setSession] = useState<boolean>();
  const [loading, setLoading] = useState(true);
  const [detalleAbierto, setDetalleAbierto] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [metodoEnvio, setMetodoEnvio] = useState<string>("");
  const [horaRetiro, setHoraRetiro] = useState<string>("");
  const [fechaEntrega, setFechaEntrega] = useState<Date | null>(null);
  const [precios, setPrecios] = useState<Record<number, number>>({});
  const [telefonoCuenta, setTelefonoCuenta] = useState<string | null>(null);
  const [datosPegados, setDatosPegados] = useState<DatosWhatsapp | null>(null);
  const { eliminarItem } = useCart();
  const redirigir = useNavigate();

  const refContacto = useRef<FormularioContactoRef>(null);
  const refEntrega = useRef<FormularioDireccionEntregaRef>(null);

  const { vaciarCarrito } = useCart();

  const { estaBloqueado } = useDiasBloqueados();

  const metodo = obtenerMetodo(metodoEnvio);

  const fechaDisponible = (d: Date) =>
    fechaPermitida(metodo, d) && !estaBloqueado(d);

  const navidad = esTemporadaNavidena();
  const fondo = navidad
    ? "fondo-navidad"
    : "bg-gradient-to-br from-pink-50 via-white to-purple-50";

  const rango = obtenerRangoHorario(metodo, fechaEntrega);
  const reglaFecha = obtenerReglaFecha(fechaEntrega);

  const esDelivery = !!metodo?.sinHora;

  const costoEnvio = calcularCostoEnvio(metodo, fechaEntrega);
  const envioPendiente = esDelivery && !fechaEntrega;

  const cambiarMetodo = (valor: string) => {
    setMetodoEnvio(valor);
    setHoraRetiro("");
    const nuevo = obtenerMetodo(valor);
    if (fechaEntrega && !fechaPermitida(nuevo, fechaEntrega)) {
      setFechaEntrega(null);
      toast.info("La fecha elegida no está disponible. Selecciona otra.");
    }
  };

  const cambiarFecha = (d: Date | null) => {
    setFechaEntrega(d);
    const nuevoRango = obtenerRangoHorario(metodo, d);
    if (
      horaRetiro &&
      !horaDisponible(horaRetiro, nuevoRango, d, ANTICIPACION_MIN)
    ) {
      setHoraRetiro("");
    }
  };

  const manejarConfirmacion = async () => {
    if (confirmando) return;

    if (!metodoEnvio) {
      toast.warning("Selecciona el método de envío.");
      return;
    }

    if (!fechaEntrega) {
      toast.warning("Selecciona la fecha de entrega.");
      return;
    }

    if (estaBloqueado(fechaEntrega)) {
      toast.warning("La fecha seleccionada no está disponible. Elige otra.");
      setFechaEntrega(null);
      return;
    }

    if (!esDelivery && !horaRetiro.trim()) {
      toast.warning(
        `Indica la ${(metodo?.etiquetaHora ?? "hora de entrega").toLowerCase()}.`,
      );
      return;
    }

    if (
      !esDelivery &&
      !horaDisponible(horaRetiro, rango, fechaEntrega, ANTICIPACION_MIN)
    ) {
      toast.warning("La hora seleccionada ya no está disponible. Elige otra.");
      setHoraRetiro("");
      return;
    }

    setConfirmando(true);
    try {
      let datos: datosFormContacto | undefined = undefined;
      if (sesion) {
        const res = refContacto.current?.getdatosFormContacto();
        if (!res) {
          setConfirmando(false);
          return;
        }
        datos = res;
      }

      const resEntrega = refEntrega.current?.getDatosEntrega();

      let datosEntrega: DatosEntregaDelivery | undefined = undefined;
      if (esDelivery) {
        if (!resEntrega) {
          setConfirmando(false);
          return;
        }
        datosEntrega = resEntrega;
      }

      const telefonoCliente = datos?.telefono ?? telefonoCuenta;
      if (
        telefonoCliente &&
        normalizarTelefono(telefonoCliente) ===
          normalizarTelefono(resEntrega?.receptorTelefono ?? "")
      ) {
        const msg =
          "El teléfono adicional debe ser distinto al teléfono de contacto.";
        refEntrega.current?.marcarErrorTelefono(msg);
        toast.warning(msg);
        setConfirmando(false);
        return;
      }

      const datosEnvio = {
        metodoEnvio,
        horaRetiro: esDelivery ? undefined : horaRetiro,
        fechaEntrega: toLocalISODate(fechaEntrega),
      };

      await generaSolicitud(items, datos, datosEnvio, datosEntrega);
      vaciarCarrito();
      vaciarProductosCarrito();
      redirigir("/solicitudExitosa");
    } catch (e) {
      console.error(e);
      toast.clearWaitingQueue();
      toast.error("Ocurrió un error al generar la solicitud");
      setConfirmando(false);
      redirigir("/");
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const sesion = await supabase.auth.getUser();
        setSession(sesion.data.user?.is_anonymous);
        const usuario = sesion.data.user;
        if (usuario && !usuario.is_anonymous) {
          const { data: c } = await supabase
            .from("profiles")
            .select("telefono")
            .eq("user_id", usuario.id)
            .order("id", { ascending: false })
            .limit(1)
            .maybeSingle();
          setTelefonoCuenta(c?.telefono ?? null);
        }

        const item = await listarProductosCarrito();
        setItems(item);
        const idsNavidad = [
          ...new Set(
            item
              .filter((i) => i.tipo_formulario === "navidad")
              .map((i) => i.producto_id),
          ),
        ];
        if (idsNavidad.length) {
          const { data } = await supabase
            .from("productos")
            .select("id, precio_base")
            .in("id", idsNavidad);
          setPrecios(
            Object.fromEntries((data ?? []).map((p) => [p.id, p.precio_base])),
          );
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const alPegar = (e: ClipboardEvent) => {
      const texto = e.clipboardData?.getData("text") ?? "";
      const datos = parsearMensajeWhatsapp(texto);

      // Menos de 3 campos = pegado normal, no se toca
      if (Object.keys(datos).length < 3) return;

      e.preventDefault();
      setDatosPegados(datos);
      toast.success("Datos pegados. Revísalos antes de confirmar.");
    };

    document.addEventListener("paste", alPegar);
    return () => document.removeEventListener("paste", alPegar);
  }, []);

  useEffect(() => {
    if (!datosPegados) return;
    const { metodoEnvio: textoMetodo, fechaEntrega: textoFecha } = datosPegados;
    if (!textoMetodo && !textoFecha) return;

    // 1. Método
    let valorMetodo = metodoEnvio;
    if (textoMetodo) {
      const encontrado = buscarMetodo(textoMetodo);
      if (encontrado) {
        valorMetodo = encontrado.value;
        setMetodoEnvio(encontrado.value);
        setHoraRetiro("");
      } else {
        toast.warning(
          "No pude identificar el método de envío. Selecciónalo a mano.",
        );
      }
    }

    // 2. Fecha, validada contra el método ya resuelto
    const fecha = textoFecha ? parsearFecha(textoFecha) : fechaEntrega;
    if (textoFecha && !fecha) {
      toast.warning("No pude leer la fecha de entrega. Selecciónala a mano.");
    }
    if (!fecha) return;

    const metodoNuevo = obtenerMetodo(valorMetodo);
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const minimo =
      metodoNuevo?.fechaMinima && metodoNuevo.fechaMinima > hoy
        ? metodoNuevo.fechaMinima
        : hoy;

    const valida =
      fecha >= minimo &&
      fechaPermitida(metodoNuevo, fecha) &&
      !estaBloqueado(fecha) &&
      (!metodoNuevo || metodoDisponibleEnFecha(metodoNuevo, fecha));

    if (valida) {
      setFechaEntrega(fecha);
      setHoraRetiro("");
    } else {
      setFechaEntrega(null);
      toast.warning(
        "La fecha no está disponible para ese método de envío. Elige otra.",
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datosPegados]);

  const eliminarItemCarrito = async (uid: UID) => {
    const item = items.find((it) => it.uid === uid);
    await eliminarImagenReferenciaSupabase(uid, item!.tipo_formulario);
    await eliminarProductoCarrito(uid);
    eliminarItem(uid);
    setItems((item) => item.filter((it) => it.uid !== uid));
  };

  const editarItem = async (item: CarritoItem) => {
    const itemsActualizados = await listarProductosCarrito();
    const itemActualizado = itemsActualizados.find((i) => i.uid === item.uid);

    const itemAEditar = itemActualizado || item;

    const atributosAcambiar = {
      uid: itemAEditar.uid,
      tamano: itemAEditar.tamano,
      tamano_id: itemAEditar.tamano_id,
      sabor_id: itemAEditar.sabor_id,
      sabor_nombre: itemAEditar.sabor_nombre,
      ruta_imagen_referencia: itemAEditar.ruta_imagen_referencia,
      detalle: itemAEditar.detalle,
      agregaNombreEdad: itemAEditar.agregaNombreEdad,
      cantidad: itemAEditar.cantidad,
      selecciones: itemAEditar.selecciones,
    };

    redirigir(`/producto/${item.producto_id}?editar=${item.uid}`, {
      state: { atributosAcambiar },
    });
  };

  const subtotal = (item: CarritoItem) =>
    (item.cantidad ?? 0) * (precios[item.producto_id] ?? 0);

  const totalNavidad = items
    .filter((i) => i.tipo_formulario === "navidad")
    .reduce((suma, i) => suma + subtotal(i), 0);

  const totalConEnvio = totalNavidad + costoEnvio;

  const normalizarTelefono = (t: string) => {
    const digitos = t.replace(/\D/g, "");
    // Quita el prefijo de Chile (56) si viene con código de país
    return digitos.startsWith("56") && digitos.length > 9
      ? digitos.slice(2)
      : digitos;
  };

  if (loading) {
    return (
      <div className={`min-h-screen ${fondo} flex items-center justify-center`}>
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-pink-500 border-t-transparent"></div>
          <p className="mt-4 text-gray-600 font-medium">
            Cargando tu carrito...
          </p>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div
        className={`min-h-screen ${fondo} flex items-center justify-center px-4`}
      >
        <div className="text-center max-w-md">
          <div className="bg-white rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-6 shadow-lg">
            <ShoppingBag className="w-12 h-12 text-pink-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Tu carrito está vacío
          </h2>
          <p className="text-gray-600 mb-6">
            ¡Agrega deliciosas tortas y galletas para comenzar!
          </p>
          <button
            onClick={() => {
              redirigir("/");
            }}
            className="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-8 py-3 rounded-full font-semibold hover:shadow-lg hover:cursor-pointer transition-all duration-300 transform hover:-translate-y-1"
          >
            Explorar Productos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${fondo} py-8 px-4 sm:px-6 lg:px-8`}>
      <div className={`${navidad ? "max-w-6xl" : "max-w-5xl"} mx-auto`}>
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
            <ShoppingBag className="w-8 h-8 text-[#6F2521]" />
            Mi Carrito
          </h1>
          <p className="text-gray-600">
            {items.length} {items.length === 1 ? "producto" : "productos"} en tu
            carrito
          </p>
        </div>
        <div
          className={
            navidad
              ? "lg:grid lg:grid-cols-[1fr_350px] lg:gap-8 lg:items-start"
              : ""
          }
        >
          <div className="min-w-0">
            {/* Lista de Items */}
            <div className="space-y-4 mb-6">
              {items.map((item) => (
                <div
                  key={item.uid}
                  className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-shadow duration-300"
                >
                  <div className="flex flex-col md:flex-row gap-4 p-4 sm:p-6">
                    {/* Imagen */}
                    <div className="relative w-full md:w-48 h-48 md:h-40 flex-shrink-0">
                      {navidad && (
                        <AceboNavidad className="absolute -top-4 -left-3.5 z-10 pointer-events-none" />
                      )}
                      <img
                        src={item.imagen_url}
                        alt={item.nombre_producto}
                        className="w-full h-full object-cover rounded-xl"
                      />
                    </div>

                    {/* Contenido */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-3 flex items-center gap-2">
                          <Cake className="w-5 h-5 text-[#C9A742]" />
                          {item.nombre_producto}
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                          {/* Campos torta y minicake */}
                          {(item.tipo_formulario === "torta" ||
                            item.tipo_formulario === "minicake") && (
                            <div className="flex items-center gap-2">
                              <Cake className="w-4 h-4 text-[#f57fa6]" />
                              <span>
                                <strong>Sabor:</strong> {item.sabor_nombre}
                              </span>
                            </div>
                          )}

                          {/* Personas — solo torta */}
                          {item.tipo_formulario === "torta" && (
                            <div className="flex items-center gap-2">
                              <Users className="w-4 h-4 text-[#f57fa6]" />
                              <span>
                                <strong>Personas:</strong> {item.tamano}{" "}
                                {item.tamano === 1 ? "persona" : "personas"}
                              </span>
                            </div>
                          )}

                          {/* Cantidad — solo galletas */}
                          {item.tipo_formulario === "galletas" && (
                            <div className="flex items-center gap-2">
                              <Package className="w-4 h-4 text-[#f57fa6]" />
                              <span>
                                <strong>Cantidad:</strong> {item.cantidad}
                              </span>
                            </div>
                          )}

                          {/* Nombre/edad — solo torta */}
                          {item.tipo_formulario === "torta" && (
                            <div className="flex items-center gap-2">
                              <Stars className="w-4 h-4 text-[#f57fa6]" />
                              <span>
                                <strong>Agrega nombre y/o edad:</strong>{" "}
                                {item.agregaNombreEdad == null
                                  ? "—"
                                  : item.agregaNombreEdad
                                    ? "Sí"
                                    : "No"}
                              </span>
                            </div>
                          )}

                          {item.tipo_formulario === "navidad" && (
                            <div className="sm:col-span-2 space-y-1">
                              <div className="flex items-center gap-2">
                                <Package className="w-4 h-4 text-[#f57fa6]" />
                                <span>
                                  <strong>Cantidad:</strong> {item.cantidad}
                                </span>
                              </div>
                              <ul className="pl-6 list-disc text-gray-700">
                                {item.selecciones?.map((sel) => (
                                  <li key={sel.opcion_id}>
                                    {sel.nombre} × {sel.cantidad}
                                  </li>
                                ))}
                              </ul>
                              <p className="font-semibold text-[#1f4a38]">
                                Valor por{" "}
                                {obtenerUnidadVenta(item.nombre_producto)}:{" "}
                                {formatearPrecio(
                                  precios[item.producto_id] ?? 0,
                                )}
                                {" · "}Subtotal:{" "}
                                {formatearPrecio(subtotal(item))}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Sección expandible de detalle — solo si contiene 'crea' o 'minicake' */}
                        {(item.nombre_producto
                          .toLocaleLowerCase()
                          .includes("crea") ||
                          item.nombre_producto
                            .toLocaleLowerCase()
                            .includes("minicake")) && (
                          <div className="mt-3">
                            <button
                              onClick={() =>
                                setDetalleAbierto(
                                  detalleAbierto === item.uid ? null : item.uid,
                                )
                              }
                              className="flex items-center gap-1 text-sm font-semibold text-pink-500 hover:text-pink-700 transition-colors"
                            >
                              {detalleAbierto === item.uid ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                              {detalleAbierto === item.uid
                                ? "Ocultar detalle"
                                : "Ver detalle del pedido"}
                            </button>

                            {detalleAbierto === item.uid && (
                              <div className="mt-3 p-4 bg-pink-50 border border-pink-100 rounded-xl space-y-3">
                                {item.detalle && (
                                  <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                                      Detalle
                                    </p>
                                    <p className="text-sm text-gray-700">
                                      {item.detalle}
                                    </p>
                                  </div>
                                )}
                                {item.ruta_imagen_referencia && (
                                  <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                                      Imagen de referencia
                                    </p>
                                    <img
                                      src={importarImagenReferenciaPorRuta(
                                        item.ruta_imagen_referencia,
                                        item.tipo_formulario,
                                      )}
                                      alt="Imagen de referencia"
                                      className="w-40 h-40 object-cover rounded-lg border border-pink-200"
                                    />
                                  </div>
                                )}
                                {!item.detalle &&
                                  !item.ruta_imagen_referencia && (
                                    <p className="text-sm text-gray-400">
                                      No se agregó detalle ni imagen de
                                      referencia.
                                    </p>
                                  )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Botones */}
                      <div className="flex flex-wrap gap-2 mt-4">
                        <button
                          onClick={() => editarItem(item)}
                          className="flex-1 sm:flex-none bg-[#C9A742] hover:bg-[#6F2521] text-white px-4 py-2 rounded-lg font-medium hover:shadow-md hover:cursor-pointer transition-all duration-300 flex items-center justify-center gap-2 text-sm"
                        >
                          <Edit3 className="w-4 h-4" />
                          Modificar
                        </button>

                        <button
                          onClick={() => eliminarItemCarrito(item.uid)}
                          className="flex-1 sm:flex-none bg-[#C9A742] hover:bg-[#6F2521] text-white px-4 py-2 rounded-lg font-medium hover:shadow-md hover:cursor-pointer transition-all duration-300 flex items-center justify-center gap-2 text-sm"
                        >
                          <Trash2 className="w-4 h-4" />
                          Eliminar
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl shadow-md p-4 sm:p-6 mb-6">
              <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-4">
                Datos de entrega del pedido
              </h3>

              <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700">
                    Fecha de entrega
                  </label>
                  <FechaEntregaPicker
                    value={fechaEntrega}
                    onChange={cambiarFecha}
                    minDaysFromToday={0}
                    fechaMinima={metodo?.fechaMinima}
                    fechaPermitida={fechaDisponible}
                  />
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-gray-700">
                      Opciones de entrega
                    </label>
                    <select
                      value={metodoEnvio}
                      onChange={(e) => cambiarMetodo(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-[#f57fa6] focus:border-transparent transition-all outline-none"
                    >
                      <option value="" disabled>
                        Selecciona un método de envío
                      </option>
                      {METODOS_ENVIO.map((m) => (
                        <option
                          key={m.value}
                          value={m.value}
                          disabled={!metodoDisponibleEnFecha(m, fechaEntrega)}
                        >
                          {m.label}
                        </option>
                      ))}
                    </select>


                    {metodo?.mensaje && (
                      <p className="text-sm text-gray-700 bg-amber-50 border border-amber-200 rounded-lg p-3 whitespace-pre-line">
                        {metodo.mensaje}
                      </p>
                    )}

                    {esDelivery && (
                      <div className="flex items-start gap-2 text-sm text-blue-900 bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span>
                          Las entregas se realizan en el rango
                          horario desde las 11:00 hrs hasta las 22:00 hrs.
                        </span>
                      </div>
                    )}

                    {reglaFecha && (
                      <p className="text-sm text-gray-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        {reglaFecha.mensaje}
                      </p>
                    )}
                    {reglaFecha && (
                      <p className="text-sm text-gray-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                        {reglaFecha.mensaje}
                      </p>
                    )}
                  </div>

                  {metodoEnvio && !esDelivery && (
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-gray-700">
                        {metodo?.etiquetaHora ?? "Hora de entrega"}
                      </label>
                      <select
                        value={horaRetiro}
                        onChange={(e) => setHoraRetiro(e.target.value)}
                        required
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-[#f57fa6] focus:border-transparent transition-all outline-none"
                      >
                        <option value="" disabled>
                          Selecciona una hora
                        </option>
                        {HORAS_DIA.map((h) => (
                          <option
                            key={h}
                            value={h}
                            disabled={
                              !horaDisponible(
                                h,
                                rango,
                                fechaEntrega,
                                ANTICIPACION_MIN,
                              )
                            }
                          >
                            {h} hrs
                          </option>
                        ))}
                      </select>
                      {rango && (
                        <p className="text-xs text-gray-500">
                          Horario disponible: {rango.desde} a {rango.hasta} hrs
                          {reglaFecha
                            ? " (horario especial 24 de diciembre)"
                            : ""}
                        </p>
                      )}
                      {rango &&
                        esHoy(fechaEntrega) &&
                        !HORAS_DIA.some((h) =>
                          horaDisponible(
                            h,
                            rango,
                            fechaEntrega,
                            ANTICIPACION_MIN,
                          ),
                        ) && (
                          <p className="text-xs text-red-500">
                            Ya no quedan horas disponibles para hoy. Elige otra
                            fecha.
                          </p>
                        )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {esDelivery && (
              <FormularioDireccionEntrega
                ref={refEntrega}
                valoresIniciales={datosPegados}
              />
            )}

            {sesion && (
              <FormularioContacto
                ref={refContacto}
                valoresIniciales={datosPegados}
              />
            )}
          </div>

          {navidad ? (
            <aside className="mt-2 lg:mt-0 lg:sticky lg:top-6">
              <ResumenPedidoNavidad
                items={items}
                fechaEntrega={fechaEntrega}
                metodoEnvio={metodoEnvio}
                horaRetiro={horaRetiro}
                confirmando={confirmando}
                total={totalConEnvio}
                costoEnvio={costoEnvio}
                envioPendiente={envioPendiente}
                onConfirmar={manejarConfirmacion}
              />
            </aside>
          ) : (
            /* Botón de Confirmación */
            <div className="sticky bottom-4 bg-white rounded-2xl shadow-2xl p-4 sm:p-6">
              {metodoEnvio && (
                <div className="flex justify-between text-sm text-gray-700 mb-3">
                  <span>Envío</span>
                  <span className="font-semibold">
                    {envioPendiente
                      ? "Elige una fecha"
                      : costoEnvio > 0
                        ? formatearPrecio(costoEnvio)
                        : "Sin costo"}
                  </span>
                </div>
              )}
              <button
                onClick={manejarConfirmacion}
                disabled={confirmando}
                className="w-full bg-[#6F2521] hover:bg-[#C9A742] text-white py-4 rounded-xl font-bold text-lg hover:shadow-2xl transition-all duration-300 hover:cursor-pointer transform hover:-translate-y-1 hover:scale-[1.02] disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:translate-y-0"
              >
                {confirmando ? "Confirmando pedido..." : "Confirmar Pedido"}
              </button>
              <p className="text-center text-xs text-gray-500 mt-3">
                Al confirmar, enviarás tu solicitud de pedido
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
