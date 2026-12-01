import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { Loader2, Minus, Plus } from "lucide-react";
import { useCartFunctions } from "../../hooks/useCartFunctions";
import useUserSession from "../../hooks/useUserSession";
import { useCart } from "../Navegacion/useCart";
import type { CarritoItem } from "../../assets/types-interfaces/types";
import { supabase } from "../../supabase/supabaseClient";
import type { SeleccionOpcion } from "../../assets/types-interfaces/interfaces";

/* ───────────── Tipos y constantes ───────────── */

export interface OpcionProducto {
    id: string | number;
    productoId: CarritoItem["producto_id"];
    nombre: string;
}

export interface PropsFormularioNavidad {
    id: CarritoItem["producto_id"];
    nombre: string;
    tipo_formulario: CarritoItem["tipo_formulario"];
    imagenes_producto?: { url: string }[];
    precio: number; // precio por unidad de venta (galleta, dúo, parejita, doypack, set)
}

type Cantidades = Record<string, number>;

const MAX_POR_OPCION = 99;

const formatoCLP = new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
});

export const formatearPrecio = (valor: number) => formatoCLP.format(valor);

/* ───────────── Unidad en que se vende el producto ─────────────
   Gana la primera regla que coincida con el nombre. Si ninguna coincide, es un "set".
   Para agregar un caso nuevo, suma una línea. */

const UNIDADES_VENTA = [
    { clave: "doypack", etiqueta: "doypack" },
    { clave: "parejita", etiqueta: "parejita" },
    { clave: "dúo", etiqueta: "dúo" },
    { clave: "cookie", etiqueta: "cookiecard" },
    { clave: "galletas", etiqueta: "galleta" },
];

const normalizar = (texto: string) =>
    texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const obtenerUnidadVenta = (nombre: string) =>
    UNIDADES_VENTA.find((u) => normalizar(nombre).includes(normalizar(u.clave)))?.etiqueta ?? "set";

/* ───────────── Función que trae las opciones del producto ───────────── */

export const obtenerOpcionesProducto = async (
    productoId: OpcionProducto["productoId"]
): Promise<OpcionProducto[]> => {
    const { data, error } = await supabase
        .from("producto_opciones")
        .select("id, productoId:producto_id, nombre")
        .eq("producto_id", productoId)
        .eq("activo", true);

    if (error) throw error;
    return data ?? [];
};

/* ───────────── Helpers ───────────── */

const limitarCantidad = (valor: number) => {
    if (Number.isNaN(valor)) return 0;
    return Math.min(MAX_POR_OPCION, Math.max(0, Math.floor(valor)));
};

/* ───────────── Componente ───────────── */

export const FormularioNavidad = ({ id, nombre, tipo_formulario, imagenes_producto, precio }: PropsFormularioNavidad) => {
    const sesion = useUserSession();
    const { agregarProductoCarrito, actualizarProductoCarrito } = useCartFunctions();
    const { agregarItem, actualizarItem } = useCart();
    const redirigir = useNavigate();

    const { search, state } = useLocation();
    const editarItem = new URLSearchParams(search).get("editar");
    const atributosAcambiar = state?.atributosAcambiar as CarritoItem | undefined;

    const [opciones, setOpciones] = useState<OpcionProducto[]>([]);
    const [cargando, setCargando] = useState(true);
    const [errorCarga, setErrorCarga] = useState(false);
    const [cantidades, setCantidades] = useState<Cantidades>({});
    const [enviando, setEnviando] = useState(false);

    /* Trae las opciones del producto */
    const cargarOpciones = useCallback(async () => {
        setCargando(true);
        setErrorCarga(false);
        try {
            setOpciones(await obtenerOpcionesProducto(id));
        } catch (error) {
            console.error("Error al traer las opciones del producto:", error);
            setErrorCarga(true);
        } finally {
            setCargando(false);
        }
    }, [id]);

    useEffect(() => {
        cargarOpciones();
    }, [cargarOpciones]);

    /* Si se está editando, restaura las cantidades una vez cargadas las opciones */
    useEffect(() => {
        if (!atributosAcambiar || opciones.length === 0) return;

        const restauradas: Cantidades = {};

        for (const seleccion of atributosAcambiar.selecciones ?? []) {
            restauradas[String(seleccion.opcion_id)] = limitarCantidad(seleccion.cantidad);
        }

        setCantidades(restauradas);
    }, [atributosAcambiar, opciones]);

    const totalGalletas = useMemo(
        () => opciones.reduce((suma, opcion) => suma + (cantidades[String(opcion.id)] ?? 0), 0),
        [opciones, cantidades]
    );

    const unidad = obtenerUnidadVenta(nombre);
    const precioTotal = totalGalletas * precio;

    const isFormComplete = totalGalletas > 0;

    const cambiarCantidad = (opcionId: OpcionProducto["id"], valor: number) => {
        setCantidades((previas) => ({ ...previas, [String(opcionId)]: limitarCantidad(valor) }));
    };

    const enviarFormulario = async (e: React.FormEvent) => {
        e.preventDefault();
        if (enviando) return;

        if (!isFormComplete) {
            toast.clearWaitingQueue();
            toast.warning("Elige al menos una opción para continuar.");
            return;
        }

        setEnviando(true);

        try {
            const imagenURL = imagenes_producto?.[0]?.url ?? "";

            const selecciones: SeleccionOpcion[] = opciones
                .filter((opcion) => (cantidades[String(opcion.id)] ?? 0) > 0)
                .map((opcion) => ({
                    opcion_id: opcion.id,
                    nombre: opcion.nombre,
                    cantidad: cantidades[String(opcion.id)],
                }));

            const base = {
                user_id: sesion?.user.id,
                nombre_producto: nombre,
                imagen_url: imagenURL,
                producto_id: id,
                tipo_formulario,
                cantidad: totalGalletas,
                selecciones,
                // Texto de respaldo, por si lo necesitas en mensajes o listados
                detalle: selecciones.map((sel) => `${sel.nombre} x${sel.cantidad}`).join(", "),
            };

            if (editarItem && atributosAcambiar) {
                const item = {
                    ...base,
                    uid: atributosAcambiar.uid,
                    ruta_imagen_referencia: atributosAcambiar.ruta_imagen_referencia,
                };

                await actualizarProductoCarrito(item);
                actualizarItem(item);

                toast.clearWaitingQueue();
                toast.info("¡Producto actualizado con éxito!");
                redirigir("/carrito");
            } else {
                const item = { ...base, uid: crypto.randomUUID() };

                await agregarProductoCarrito(item);
                agregarItem(item);

                toast.clearWaitingQueue();
                toast.success("¡Producto agregado al carrito!");
                redirigir("/");
            }
        } catch (error) {
            console.error("Error al guardar el pedido:", error);
            toast.clearWaitingQueue();
            toast.error("No pudimos guardar tu pedido. Inténtalo nuevamente.");
        } finally {
            setEnviando(false);
        }
    };

    /* ───────────── Render ───────────── */

    return (
        <form
            onSubmit={enviarFormulario}
            style={{ fontFamily: "'Quicksand', sans-serif" }}
            className="bg-white rounded-3xl shadow-[0_8px_28px_rgba(31,74,56,0.14)] p-6 md:p-8 max-w-2xl mx-auto text-[#3b1a1f]"
        >
            <h2 className="text-[28px] font-bold text-[#1f4a38] mb-2">Personaliza tu pedido</h2>
            <p className="text-[15px] text-[#7a6a6e] mb-6">
                Elige la cantidad que quieres de cada opción.
            </p>

            {/* Opciones del producto */}
            {cargando && (
                <div className="flex items-center gap-2 py-8 justify-center text-[#1f4a38] font-semibold" role="status">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Cargando opciones…
                </div>
            )}

            {!cargando && errorCarga && (
                <div className="rounded-[10px] border border-[#e3c06f] bg-[#fdecef] p-4 text-[#8a1f47] text-[15px]">
                    <p className="mb-3">No pudimos cargar las opciones de este producto.</p>
                    <button
                        type="button"
                        onClick={cargarOpciones}
                        className="rounded-xl border-[1.5px] border-[#1f4a38] px-4 py-2 font-bold text-[#1f4a38] hover:bg-[#1f4a38] hover:text-[#fffaf3] transition-colors"
                    >
                        Reintentar
                    </button>
                </div>
            )}

            {!cargando && !errorCarga && opciones.length === 0 && (
                <p className="rounded-[10px] border border-[#e3c06f] bg-[#fdecef] p-4 text-[#8a1f47] text-[15px]">
                    Este producto aún no tiene opciones disponibles.
                </p>
            )}

            {!cargando && !errorCarga && opciones.length > 0 && (
                <ul className="space-y-3">
                    {opciones.map((opcion) => {
                        const clave = String(opcion.id);
                        const cantidad = cantidades[clave] ?? 0;
                        const inputId = `opcion-${clave}`;

                        return (
                            <li
                                key={clave}
                                className={`flex items-center justify-between gap-4 rounded-2xl border-[1.5px] px-4 py-3 transition-colors ${
                                    cantidad > 0
                                        ? "border-[#c9a742] bg-[#fdecef]"
                                        : "border-[#c9a742]/50 bg-white"
                                }`}
                            >
                                <div className="min-w-0">
                                    <label htmlFor={inputId} className="block text-base font-bold text-[#1f4a38] mb-0 truncate">
                                        {opcion.nombre}
                                    </label>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => cambiarCantidad(opcion.id, cantidad - 1)}
                                        disabled={cantidad === 0}
                                        aria-label={`Quitar una unidad de ${opcion.nombre}`}
                                        className="w-10 h-10 rounded-full border-[1.5px] border-[#1f4a38] text-[#1f4a38] flex items-center justify-center hover:bg-[#1f4a38] hover:text-[#fffaf3] transition-colors disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#1f4a38] disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a742]"
                                    >
                                        <Minus className="w-4 h-4" />
                                    </button>

                                    <input
                                        id={inputId}
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        max={MAX_POR_OPCION}
                                        placeholder="0"
                                        value={cantidad === 0 ? "" : cantidad}
                                        onChange={(e) =>
                                            cambiarCantidad(opcion.id, e.target.value === "" ? 0 : Number(e.target.value))
                                        }
                                        className="w-16 text-center rounded-xl border-[1.5px] border-[#c9a742] bg-white py-2.5 text-base font-bold text-[#3b1a1f] outline-none focus:ring-2 focus:ring-[#c9a742] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => cambiarCantidad(opcion.id, cantidad + 1)}
                                        disabled={cantidad >= MAX_POR_OPCION}
                                        aria-label={`Agregar una unidad de ${opcion.nombre}`}
                                        className="w-10 h-10 rounded-full border-[1.5px] border-[#1f4a38] bg-[#1f4a38] text-[#fffaf3] flex items-center justify-center hover:bg-[#2f7a56] hover:border-[#2f7a56] transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a742]"
                                    >
                                        <Plus className="w-4 h-4" />
                                    </button>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}

            {/* Total */}
            {!cargando && !errorCarga && opciones.length > 0 && (
                <div
                    className="mt-5 rounded-[10px] border border-[#e3c06f] bg-[#fdecef] px-4 py-3"
                    aria-live="polite"
                >
                    <div className="flex items-start gap-2.5">
                        <span className="text-[#b8923a] text-lg leading-tight" aria-hidden="true">✦</span>
                        <div className="flex-1 text-sm leading-normal text-[#8a1f47]">
                            <p>Valor por {unidad}: {formatearPrecio(precio)}</p>
                            {totalGalletas > 0 && (
                                <div className="mt-1 flex items-baseline justify-between gap-4">
                                    <p>Cantidad: {totalGalletas}</p>
                                    <p className="text-xl font-bold text-[#1f4a38]">{formatearPrecio(precioTotal)}</p>
                                </div>
                            )}
                            {totalGalletas === 0 && <p className="mt-1">Aún no has elegido cantidades.</p>}
                        </div>
                    </div>
                </div>
            )}

            {/* Botón agregar al carrito / actualizar producto */}
            <button
                type="submit"
                disabled={enviando || cargando || errorCarga || !isFormComplete}
                aria-disabled={enviando || cargando || errorCarga || !isFormComplete}
                title={!isFormComplete ? "Elige al menos una opción para continuar" : ""}
                className="mt-6 w-full h-[54px] rounded-xl bg-[#1f4a38] text-[#fffaf3] text-lg font-bold transition-colors hover:bg-[#2f7a56] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#1f4a38] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a742]"
            >
                {enviando
                    ? "Agregando..."
                    : `${editarItem ? "Actualizar producto" : "Agregar al carrito"}${isFormComplete ? ` · ${formatearPrecio(precioTotal)}` : ""}`}
            </button>
        </form>
    );
};