    export interface DatosWhatsapp {
    nombreCompleto?: string;
    telefono?: string;
    email?: string;
    comuna?: string;
    direccion?: string;
    calleReferencia?: string;
    casaDepto?: string;
    numeroDepto?: string;
    receptorNombre?: string;
    receptorTelefono?: string;
    metodoEnvio?: string;
    fechaEntrega?: string;
    }

    export const normalizar = (s: string) =>
    s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // quita tildes
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ") // quita *, /, etc.
        .replace(/\s+/g, " ")
        .trim();

    const ALIAS: [keyof DatosWhatsapp, string[]][] = [
    ["nombreCompleto", ["nombre y apellido", "nombre completo", "nombre"]],
    ["telefono", ["telefono de contacto", "telefono contacto", "telefono"]],
    ["email", ["email", "e mail", "correo", "mail"]],
    ["comuna", ["comuna"]],
    ["direccion", ["direccion de entrega", "direccion"]],
    ["calleReferencia", ["calle de referencia", "calle referencia", "referencia"]],
    ["casaDepto", ["casa depto", "casa o depto", "casa departamento"]],
    ["numeroDepto", ["nro depto", "numero depto", "n depto", "nro de depto", "numero de depto", "numero de departamento"]],
    ["receptorNombre", ["nombre de quien recibe", "quien recibe", "recibe"]],
    ["receptorTelefono", ["telefono adicional", "telefono 2", "telefono receptor"]],
    ["metodoEnvio", ["opción de entrega", "entrega", "opción entrega", "tipo de entrega", "envio"]],
    ["fechaEntrega", ["fecha de entrega", "fecha entrega", "fecha"]],
    ];

    export const parsearMensajeWhatsapp = (texto: string): DatosWhatsapp => {
    const resultado: DatosWhatsapp = {};

    for (const linea of texto.split(/\r?\n/)) {
        const idx = linea.indexOf(":");
        if (idx === -1) continue;

        const etiqueta = normalizar(linea.slice(0, idx));
        const valor = linea
        .slice(idx + 1)
        .replace(/[*_~]/g, "") // formato de WhatsApp
        .trim();
        if (!valor) continue;

        const campo = ALIAS.find(([, alias]) => alias.includes(etiqueta))?.[0];
        if (campo && !resultado[campo]) resultado[campo] = valor;
    }

    // Respaldo: si no hubo línea de email, busca uno en todo el texto
    if (!resultado.email) {
        const m = texto.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
        if (m) resultado.email = m[0];
    }

    return resultado;
    };

export const separarNombre = (completo: string) => {
  const p = completo.trim().split(/\s+/);
  if (p.length <= 1) return { nombre: p[0] ?? "", apellido: "" };
  if (p.length === 2) return { nombre: p[0], apellido: p[1] };
  if (p.length === 3) return { nombre: p[0], apellido: p.slice(1).join(" ") };
  return { nombre: p.slice(0, 2).join(" "), apellido: p.slice(2).join(" ") };
};

export const interpretarCasaDepto = (texto: string) => {
  const t = normalizar(texto);
  const esDepto = /\b(depto|dpto|departamento|dep)\b/.test(t) || /^\d/.test(t);
  if (!esDepto) return { deptoOCasa: "Casa" as const, numeroDepto: "" };

  const numeroDepto = texto
    .replace(/departamento|depto|dpto|\bdep\b|n[°º]|[#.:]/gi, "")
    .trim();
  return { deptoOCasa: "Departamento" as const, numeroDepto };
};

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export const parsearFecha = (texto: string): Date | null => {
  let dia: number;
  let mes: number;
  let anio: number | undefined;

  const num = texto.match(/(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?/);
  if (num) {
    dia = +num[1];
    mes = +num[2] - 1;
    if (num[3]) anio = +num[3] < 100 ? 2000 + +num[3] : +num[3];
  } else {
    const txt = normalizar(texto).match(
      /(\d{1,2})\s*(?:de\s+)?([a-z]+)(?:\s+(?:de\s+)?(\d{4}))?/,
    );
    if (!txt) return null;
    dia = +txt[1];
    mes = MESES.indexOf(txt[2]);
    if (mes === -1) return null;
    if (txt[3]) anio = +txt[3];
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

const fecha = new Date(anio ?? hoy.getFullYear(), mes, dia);

  // Rechaza fechas imposibles como 31/02
  if (fecha.getMonth() !== mes || fecha.getDate() !== dia) return null;
  return fecha;
};