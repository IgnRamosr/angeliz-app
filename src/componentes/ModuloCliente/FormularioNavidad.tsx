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
    precio: number;
}

type Cantidades = Record<string, number>;

const MAX_POR_OPCION = 99;

const formatoCLP = new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
});

export const formatearPrecio = (valor: number) => formatoCLP.format(valor);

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

const limitarCantidad = (valor: number) => {
    if (Number.isNaN(valor)) return 0;
    return Math.min(MAX_POR_OPCION, Math.max(0, Math.floor(valor)));
};

/* ═════════════════════════════════════════════════════
   PARTE 1: NavidadCampos
   El formulario en sí. No sabe nada del carrito.
   ═════════════════════════════════════════════════════ */

export interface DatosNavidad {
    selecciones: SeleccionOpcion[];
    cantidad: number;
    detalle: string;
}

interface PropsNavidadCampos {
    productoId: CarritoItem["producto_id"];
    nombre: string;
    precio: number;
    seleccionesIniciales?: SeleccionOpcion[];
    titulo?: string;
    textoBoton: string;
    textoEnviando?: string;
    enviando: boolean;
    onSubmit: (datos: DatosNavidad) => void | Promise<void>;
    onCancelar?: () => void;
    className?: string;
}

export const NavidadCampos = ({
    productoId,
    nombre,
    precio,
    seleccionesIniciales,
    titulo = "Personaliza tu pedido",
    textoBoton,
    textoEnviando = "Guardando...",
    enviando,
    onSubmit,
    onCancelar,
    className = "bg-white rounded-3xl shadow-[0_8px_28px_rgba(31,74,56,0.14)] p-6 md:p-8 max-w-2xl mx-auto text-[#3b1a1f]",
}: PropsNavidadCampos) => {
    const [opciones, setOpciones] = useState<OpcionProducto[]>([]);
    const [cargando, setCargando] = useState(true);
    const [errorCarga, setErrorCarga] = useState(false);

    // Las cantidades se precargan al montar
    const [cantidades, setCantidades] = useState<Cantidades>(() => {
        const inicial: Cantidades = {};
        for (const s of seleccionesIniciales ?? []) {
            inicial[String(s.opcion_id)] = limitarCantidad(s.cantidad);
        }
        return inicial;
    });

    const cargarOpciones = useCallback(async () => {
        setCargando(true);
        setErrorCarga(false);
        try {
            setOpciones(await obtenerOpcionesProducto(productoId));
        } catch (error) {
            console.error("Error al traer las opciones del producto:", error);
            setErrorCarga(true);
        } finally {
            setCargando(false);
        }
    }, [productoId]);

    useEffect(() => {
        cargarOpciones();
    }, [cargarOpciones]);

    // Si una opción se desactivó después del pedido, igual la mostramos
    const opcionesVisibles = useMemo(() => {
        const faltantes = (seleccionesIniciales ?? [])
            .filter((s) => !opciones.some((o) => String(o.id) === String(s.opcion_id)))
            .map((s) => ({ id: s.opcion_id, productoId, nombre: s.nombre }));
        return [...opciones, ...faltantes];
    }, [opciones, seleccionesIniciales, productoId]);

    const totalGalletas = useMemo(
        () => opcionesVisibles.reduce((suma, o) => suma + (cantidades[String(o.id)] ?? 0), 0),
        [opcionesVisibles, cantidades]
    );

    const unidad = obtenerUnidadVenta(nombre);
    const precioTotal = totalGalletas * precio;
    const isFormComplete = totalGalletas > 0;

    const cambiarCantidad = (opcionId: OpcionProducto["id"], valor: number) => {
        setCantidades((previas) => ({ ...previas, [String(opcionId)]: limitarCantidad(valor) }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (enviando) return;

        if (!isFormComplete) {
            toast.clearWaitingQueue();
            toast.warning("Elige al menos una opción para continuar.");
            return;
        }

        const selecciones: SeleccionOpcion[] = opcionesVisibles
            .filter((o) => (cantidades[String(o.id)] ?? 0) > 0)
            .map((o) => ({
                opcion_id: o.id,
                nombre: o.nombre,
                cantidad: cantidades[String(o.id)],
            }));

        onSubmit({
            selecciones,
            cantidad: totalGalletas,
            detalle: selecciones.map((s) => `${s.nombre} x${s.cantidad}`).join(", "),
        });
    };

    return (
        <form onSubmit={handleSubmit} style={{ fontFamily: "'Quicksand', sans-serif" }} className={className}>
            <h2 className="text-[28px] font-bold text-[#1f4a38] mb-2">{titulo}</h2>
            <p className="text-[15px] text-[#7a6a6e] mb-6">
                Elige la cantidad que quieres de cada opción.
            </p>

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

            {!cargando && !errorCarga && opcionesVisibles.length === 0 && (
                <p className="rounded-[10px] border border-[#e3c06f] bg-[#fdecef] p-4 text-[#8a1f47] text-[15px]">
                    Este producto aún no tiene opciones disponibles.
                </p>
            )}

            {!cargando && !errorCarga && opcionesVisibles.length > 0 && (
                <ul className="space-y-3">
                    {opcionesVisibles.map((opcion) => {
                        const clave = String(opcion.id);
                        const cantidad = cantidades[clave] ?? 0;
                        const inputId = `opcion-${clave}`;

                        return (
                            <li
                                key={clave}
                                className={`flex items-center justify-between gap-4 rounded-2xl border-[1.5px] px-4 py-3 transition-colors ${cantidad > 0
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

            {!cargando && !errorCarga && opcionesVisibles.length > 0 && (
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

            <button
                type="submit"
                disabled={enviando || cargando || errorCarga || !isFormComplete}
                aria-disabled={enviando || cargando || errorCarga || !isFormComplete}
                title={!isFormComplete ? "Elige al menos una opción para continuar" : ""}
                className="mt-6 w-full h-[54px] rounded-xl bg-[#1f4a38] text-[#fffaf3] text-lg font-bold transition-colors hover:bg-[#2f7a56] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#1f4a38] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a742]"
            >
                {enviando
                    ? textoEnviando
                    : `${textoBoton}${isFormComplete ? ` · ${formatearPrecio(precioTotal)}` : ""}`}
            </button>

            {onCancelar && (
                <button
                    type="button"
                    onClick={onCancelar}
                    disabled={enviando}
                    className="mt-3 w-full h-[48px] rounded-xl border-[1.5px] border-[#1f4a38] text-[#1f4a38] font-bold hover:bg-[#1f4a38] hover:text-[#fffaf3] transition-colors disabled:opacity-50"
                >
                    Cancelar
                </button>
            )}
        </form>
    );
};

/* ═════════════════════════════════════════════════════
   PARTE 2: FormularioNavidad
   Lo que usa el cliente. Es el mismo de antes, pero ahora
   solo maneja el carrito y delega el formulario a NavidadCampos.
   ═════════════════════════════════════════════════════ */

export const FormularioNavidad = ({ id, nombre, tipo_formulario, imagenes_producto, precio }: PropsFormularioNavidad) => {
    const sesion = useUserSession();
    const { agregarProductoCarrito, actualizarProductoCarrito } = useCartFunctions();
    const { agregarItem, actualizarItem } = useCart();
    const redirigir = useNavigate();

    const { search, state } = useLocation();
    const editarItem = new URLSearchParams(search).get("editar");
    const atributosAcambiar = state?.atributosAcambiar as CarritoItem | undefined;

    const [enviando, setEnviando] = useState(false);

    const guardar = async ({ selecciones, cantidad, detalle }: DatosNavidad) => {
        setEnviando(true);
        try {
            const base = {
                user_id: sesion?.user.id,
                nombre_producto: nombre,
                imagen_url: imagenes_producto?.[0]?.url ?? "",
                producto_id: id,
                tipo_formulario,
                cantidad,
                selecciones,
                detalle,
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

    return (
        <NavidadCampos
            productoId={id}
            nombre={nombre}
            precio={precio}
            seleccionesIniciales={atributosAcambiar?.selecciones}
            textoBoton={editarItem ? "Actualizar producto" : "Agregar al carrito"}
            textoEnviando="Agregando..."
            enviando={enviando}
            onSubmit={guardar}
        />
    );
};