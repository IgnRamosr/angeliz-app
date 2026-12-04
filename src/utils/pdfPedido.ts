    // src/utils/pdfPedido.ts
    import jsPDF from "jspdf";
    import { registrarFuentes } from "./pdfEntrega";
    import type { ItemResumenPedido } from "../hooks/useOrders";

    export type DatosPedidoPdf = {
    pedidoId: number;
    nombre?: string | null;
    fechaEntrega?: string | null;
    horaRetiro?: string | null;
    metodoEnvio?: string | null;
    items: ItemResumenPedido[];
    };

    const ROSADO = "#e94f9e";
    const CAFE = "#6F2521";
    const formatearCLP = (n: number) =>
    new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" }).format(
        n,
    );

    function lineasDeItem(it: ItemResumenPedido): string[] {
    const lineas: string[] = [];
    const cantidad = it.cantidad_navidad ?? it.cantidad;
    if (cantidad) lineas.push(`Cantidad: ${cantidad}`);
    if (it.tamano_personas) lineas.push(`Tamaño: ${it.tamano_personas}`);
    if (it.sabor_nombre) lineas.push(`Sabor: ${it.sabor_nombre}`);
    const detalle =
        it.detalle_navidad ??
        it.detalle_galletas ??
        it.detalle_minicake ??
        it.detalle;
    if (detalle?.trim()) lineas.push(`Detalle: ${detalle.trim()}`);
    return lineas;
    }

    export async function generarPdfPedido(datos: DatosPedidoPdf) {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    await registrarFuentes(doc);

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 60;
    const marginBottom = 60;
    const anchoTexto = pageWidth - marginX * 2;
    const centerX = pageWidth / 2;

    let y = 80;

    // Si el siguiente bloque no cabe, pasa a una página nueva
    const asegurarEspacio = (necesario: number) => {
    if (y + necesario > pageHeight - marginBottom) {
        doc.addPage();
        y = 60;
        doc.setFont("LeagueSpartan", "bold");
        doc.setFontSize(10);
        doc.setTextColor("#000000");
        doc.text(`PEDIDO N° ${datos.pedidoId} (CONTINUACIÓN)`, centerX, y, {
        align: "center",
        });
        y += 10;
    }
    };



    y += 45;
    doc.setFont("AbrilFatface", "normal");
    doc.setFontSize(20);
    doc.setTextColor("#000000");
    doc.text("Resumen del Pedido", centerX, y, { align: "center" });

    // Datos del pedido
    y += 40;
    doc.setFont("LeagueSpartan", "bold");
    doc.setFontSize(16);
    const cabecera = [
        `Pedido N° ${datos.pedidoId}`,
        `Nombre: ${datos.nombre?.trim() || "—"}`,
        datos.fechaEntrega ? `Fecha de entrega: ${datos.fechaEntrega}` : null,
        datos.horaRetiro ? `Hora de retiro: ${datos.horaRetiro}` : null,
        datos.metodoEnvio ? `Entrega: ${datos.metodoEnvio}` : null,
    ].filter((l): l is string => l !== null);

    for (const linea of cabecera) {
        y += 22;
        doc.text(linea.toUpperCase(), centerX, y, { align: "center" });
    }

    // Ítems
    y += 20;
    doc.setDrawColor(ROSADO);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 10;

    if (datos.items.length === 0) {
        y += 22;
        doc.setFontSize(12);
        doc.text("SIN PRODUCTOS REGISTRADOS", centerX, y, { align: "center" });
    }

    datos.items.forEach((it, idx) => {
        const lineas = lineasDeItem(it).flatMap(
        (l) => doc.splitTextToSize(l.toUpperCase(), anchoTexto - 12) as string[],
        );
        asegurarEspacio(30 + lineas.length * 15);

        y += 24;
        doc.setFont("LeagueSpartan", "bold");
        doc.setFontSize(14);
        doc.setTextColor(CAFE);
        doc.text(
        `${idx + 1}. ${(it.producto_nombre ?? "Producto").toUpperCase()}`,
        marginX,
        y,
        );

        const subtotal = Number(it.item_subtotal ?? 0);
        if (subtotal > 0) {
        doc.text(formatearCLP(subtotal), pageWidth - marginX, y, {
            align: "right",
        });
        }

        doc.setFontSize(11);
        doc.setTextColor("#000000");
        for (const linea of lineas) {
        y += 15;
        doc.text(linea, marginX + 12, y);
        }
    });

    const total = datos.items.reduce(
        (acc, it) => acc + Number(it.item_subtotal ?? 0),
        0,
    );

    if (total > 0) {
        asegurarEspacio(50);
        y += 20;
        doc.setDrawColor(ROSADO);
        doc.line(marginX, y, pageWidth - marginX, y);

        y += 26;
        doc.setFont("LeagueSpartan", "bold");
        doc.setFontSize(16);
        doc.setTextColor(CAFE);
        doc.text("TOTAL", marginX, y);
        doc.text(formatearCLP(total), pageWidth - marginX, y, { align: "right" });
    }

    // Firma de marca en la última página
    asegurarEspacio(60);
    y += 50;
    doc.setFont("Allura", "normal");
    doc.setFontSize(30);
    doc.setTextColor(CAFE);
    doc.text("Angeliz.cl", centerX, y, { align: "center" });

    return doc;
    }
