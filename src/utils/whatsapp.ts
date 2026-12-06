    import { supabase } from "../supabase/supabaseClient";

    /* =========================
    *  Helpers de formato
    * ========================= */
    export function fmtFecha(iso?: string | null) {
    if (!iso) return "—";
    const utcString = /Z|[+-]\d{2}:\d{2}$/.test(iso) ? iso : iso + "Z";
    const d = new Date(utcString);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("es-CL", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "America/Santiago",
    });
    }

    /** Normaliza a E.164 para Chile (56…) y deja sólo dígitos.
     * Casos:
     *  - "+56 9 6493 4531"  -> "56964934531"
     *  - "9 6493 4531"      -> "56964934531"
     *  - "964934531"        -> "56964934531"
     *  - "022345678" (fijo) -> "5622345678"
     */
    export function toE164CL(raw?: string | null): string | null {
    if (!raw) return null;
    let digits = (raw + "").replace(/[^\d]/g, "");

    // Quitar ceros iniciales redundantes tipo "09..." o "022..."
    if (digits.startsWith("0")) {
        digits = digits.replace(/^0+/, "");
    }

    // Si ya viene con 56
    if (digits.startsWith("56")) return digits;

    // Si viene con 569… o 56… ya habríamos retornado arriba.
    // Si es móvil nacional 9 dígitos (ej: 9xxxxxxxy) -> 56 + 9 dígitos
    if (digits.length === 9) return `56${digits}`;

    // Si es fijo 8 dígitos (ej: 2xxxxxxx) -> 56 + 8 dígitos
    if (digits.length === 8) return `56${digits}`;

    // Si viene con código de área (ej: 22xxxxxxx => 9 dígitos) -> 56 + 9 dígitos
    if (digits.length === 9 && /^[2-9]/.test(digits)) return `56${digits}`;

    // Último recurso: si es > 8 y < 12, anteponemos 56
    if (digits.length >= 8 && digits.length <= 11) return `56${digits}`;

    return null;
    }

    export function normalizarSelecciones(
    sel: unknown,
    ): { label: string | null; value: string }[] {
    if (!sel) return [];
    const val = (v: unknown) =>
        Array.isArray(v)
        ? v.join(", ")
        : typeof v === "object" && v !== null
            ? JSON.stringify(v)
            : String(v);

    // Si llega como string JSON
    if (typeof sel === "string") {
        try {
        return normalizarSelecciones(JSON.parse(sel));
        } catch {
        return [{ label: null, value: sel }];
        }
    }

    // ["Opción A", "Opción B"] o [{ nombre: "..." }]
    if (Array.isArray(sel)) {
        return sel.map((x) => {
        if (typeof x === "object" && x !== null) {
            const o = x as any;
            const nombre = o.nombre ?? o.label ?? JSON.stringify(x);
            const cant = o.cantidad != null ? `${o.cantidad}× ` : "";
            return { label: null, value: `${cant}${nombre}` };
        }
        return { label: null, value: String(x) };
        });
    }

    // { "Sabor": "Chocolate", "Relleno": ["Manjar", "Nuez"] }
    if (typeof sel === "object") {
        return Object.entries(sel as Record<string, unknown>)
        .filter(
            ([, v]) =>
            v !== null && v !== "" && !(Array.isArray(v) && v.length === 0),
        )
        .map(([k, v]) => ({ label: k, value: val(v) }));
    }

    return [{ label: null, value: String(sel) }];
    }

    function formatSelecciones(sel: unknown): string[] {
    return normalizarSelecciones(sel).map(({ label, value }) =>
        label ? `   • ${label}: ${value}` : `   • ${value}`,
    );
    }

    type ItemDetalle = {
    nombre_producto?: string | null;
    tipo_formulario?: string | null;
    tamano?: number | null;
    cantidad?: number | null;
    sabor_nombre?: string | null;
    detalle?: string | null;
    ruta_imagen_referencia?: string | null;
    agregar_nombre_edad?: boolean | null;
    selecciones?: unknown | null;
    subtotal?: number | null;
    };

    type PedidoDetalleParaWA = {
    id: number;
    contacto_nombre?: string | null;
    contacto_apellido?: string | null;
    contacto_telefono?: string | null;
    fecha_solicitud?: string | null;
    fecha_entrega?: string | null;
    metodo_envio?: string | null;
    hora_retiro?: string | null;
    costo_envio?: number | null;
    items: ItemDetalle[];
    };

    // + NUEVO: helper para traer ítems del pedido
    // utils.ts
    export async function fetchPedidoParaWA(pedidoId: number) {
    const { data, error } = await supabase
        .from("pedido_detalle_admin")
        .select("*")
        .eq("pedido_id", pedidoId)
        .order("item_id", { ascending: true });

    if (error) {
        console.error("Error cargando pedido:", error.message);
        return null;
    }

    const filas = data ?? [];
    if (!filas.length) return null;

    const f = filas[0];
    const items = filas
        .filter((r: any) => r.item_id !== null)
        .map((r: any) => ({
        nombre_producto: r.producto_nombre ?? "Producto",
        tipo_formulario: r.tipo_formulario ?? null,
        tamano: r.tamano_personas ?? null,
        cantidad: r.cantidad ?? r.cantidad_navidad ?? null,
        sabor_nombre: r.sabor_nombre ?? null,
        detalle: r.detalle ?? r.detalle_galletas ?? r.detalle_minicake ?? null,
        ruta_imagen_referencia: r.ruta_imagen_referencia ?? null,
        agregar_nombre_edad: r.agregar_nombre_edad ?? null,
        selecciones: r.selecciones_navidad ?? null,
        subtotal: r.item_subtotal ?? null,
        }));

    return {
        id: f.pedido_id as number,
        contacto_nombre: f.cliente_nombre,
        contacto_apellido: f.cliente_apellido,
        contacto_telefono: f.cliente_telefono,
        fecha_solicitud: f.fecha_solicitud,
        fecha_entrega: f.pedido_fecha_entrega,
        metodo_envio: f.pedido_metodo_envio,
        costo_envio: f.pedido_costo_envio ?? 0,
        hora_retiro: f.pedido_hora_retiro,
        items,
    } as PedidoDetalleParaWA;
    }

    export function fmtCLP(n?: number | null) {
    if (n == null) return "—";
    return Number(n).toLocaleString("es-CL", {
        style: "currency",
        currency: "CLP",
        maximumFractionDigits: 0,
    });
    }

    export function totalItems(items: { subtotal?: number | null }[]) {
    return items.reduce((acc, it) => acc + (Number(it.subtotal) || 0), 0);
    }

    export function totalPedido(
    items: { subtotal?: number | null }[],
    envio?: number | null,
    ) {
    return totalItems(items) + (Number(envio) || 0);
    }

    export function cantidadItem(it: any): number {
    if (it.tipo_formulario === "galletas") return Number(it.cantidad) || 1;
    if (it.tipo_formulario === "navidad") return Number(it.cantidad_navidad) || 1;
    return 1;
    }

    export function precioUnitario(it: any): number | null {
    if (it.precio_base != null) return Number(it.precio_base);
    if (it.subtotal == null) return null;
    return Number(it.subtotal) / cantidadItem(it);
    }

    export function buildWhatsAppHrefFromPedido(p: PedidoDetalleParaWA) {
    const phone = toE164CL(p.contacto_telefono);
    if (!phone) return null;

    const fechaSolicitud = p.fecha_solicitud
        ? new Date(
            /Z|[+-]\d{2}:\d{2}$/.test(p.fecha_solicitud)
            ? p.fecha_solicitud
            : p.fecha_solicitud + "Z",
        ).toLocaleString("es-CL", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "America/Santiago",
        })
        : "—";

    const nombreCliente = [p.contacto_nombre, p.contacto_apellido]
        .filter(Boolean)
        .join(" ")
        .trim();

    const separador = "\n————————————\n";

    const lineas = p.items.map((it, i) => {
        const nombreProducto = it.nombre_producto ?? "Producto";
        const tipo = it.tipo_formulario ?? "";
        const esCrea = nombreProducto.toLowerCase().includes("crea");
        const esMini =
        tipo === "minicake" || nombreProducto.toLowerCase().includes("minicake");
        const esNavidad = tipo === "navidad";

        const partes: string[] = [`*${i + 1}. ${nombreProducto}*`];

        if (tipo === "torta" && it.tamano)
        partes.push(
            `\u{1F465} ${it.tamano} ${it.tamano === 1 ? "persona" : "personas"}`,
        );

        if (tipo === "galletas" && it.cantidad)
        partes.push(`\u{1F36A} Cantidad: ${it.cantidad} unid.`);

        if (esNavidad && it.cantidad)
        partes.push(
            `\u{1F384} Total: ${it.cantidad} ${it.cantidad === 1 ? "opción" : "opciones"}`,
        );

        if (esNavidad) {
        const sels = formatSelecciones(it.selecciones);
        if (sels.length) partes.push(`\u{1F381} Opciones:\n${sels.join("\n")}`);
        }

        if ((tipo === "torta" || esMini) && it.sabor_nombre)
        partes.push(`\u{1F382} Sabor: ${it.sabor_nombre}`);

        if (
        tipo === "torta" &&
        it.agregar_nombre_edad !== null &&
        !esCrea &&
        !esMini
        )
        partes.push(
            `\u{1F464} Agrega Nombre/Edad: ${it.agregar_nombre_edad ? "Sí" : "No"}`,
        );

        if ((tipo === "torta" || esCrea || esMini) && it.detalle)
        partes.push(`\u{1F4DD} Detalle: ${it.detalle}`);

        if ((tipo === "torta" || esCrea || esMini) && it.ruta_imagen_referencia)
        partes.push(`\u{1F5BC} _(incluye imagen de referencia)_`);

        if (it.subtotal != null)
        partes.push(`\u{1F4B0} Subtotal: ${fmtCLP(it.subtotal)}`);

        return partes.join("\n");
    });

    const fechaEntregaTexto = p.fecha_entrega
        ? (() => {
            const [y, m, d] = p.fecha_entrega!.split("T")[0].split("-").map(Number);
            return new Date(y, m - 1, d).toLocaleDateString("es-CL");
        })()
        : "—";

    const header =
        `Hola${nombreCliente ? ` ${nombreCliente}` : ""} \u{1F44B}\n` +
        `Te contactamos de *Angeliz* por tu *pedido #${p.id}*.\n` +
        `\u{1F550} Solicitud: ${fechaSolicitud}\n` +
        `\u{1F4C5} Entrega: ${fechaEntregaTexto}\n` +
        (p.metodo_envio
        ? `\u{1F69A} Envío: ${p.metodo_envio}${p.hora_retiro ? ` (${p.hora_retiro})` : ""}\n`
        : "");

    const cuerpo =
        `\n*\u{1F4E6} Detalle de tu pedido:*\n` +
        separador +
        lineas.join(separador) +
        separador;
        const envio = Number(p.costo_envio) || 0;
        const hayTotal = p.items.some((it) => it.subtotal != null);
        const envioTexto = envio > 0 ? `\u{1F69A} Envío: ${fmtCLP(envio)}\n` : "";
        const totalTexto = hayTotal
        ? `${envioTexto}*\u{1F4B5} Total: ${fmtCLP(totalPedido(p.items, envio))}*\n\n`
        : "";

    const footer = `\u00BFConfirmamos tu pedido o necesitas ajustar algo? \u{1F60A}`;

    let texto = `${header}${cuerpo}${totalTexto}${footer}`;
    if (texto.length > 3800) {
        texto = `${header}${cuerpo.slice(0, 3600)}…\n${totalTexto}${footer}`;
    }

    return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(texto)}`;
    }

    export function openWhatsApp(href: string | null) {
    if (!href) return;
    window.open(href, "_blank", "noopener,noreferrer");
    }
