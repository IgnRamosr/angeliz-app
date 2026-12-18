    export type MetodoEnvio = {
    value: string;
    label: string;
    horario?: { desde: string; hasta: string };
    fechaMinima?: Date;
    soloDiasHabiles?: boolean; // lunes a viernes
    diasPermitidos?: number[];
    sinHora?: boolean;
    mensaje?: string;
    etiquetaHora?: string;
    };

    const COMUNAS_SANTIAGO_URBANO = [
    "Ñuñoa",
    "Providencia",
    "Recoleta",
    "Independencia",
    "Conchalí",
    "Quinta Normal",
    "Santiago",
    "Huechuraba",
    "La Reina",
    "Peñalolén",
    "La Florida",
    "La Granja",
    "San Ramón",
    "La Cisterna",
    "Lo Espejo",
    "Quilicura",
    "San Joaquín",
    "Renca",
    "Cerro Navia",
    "Cerrillos",
    "San Miguel",
    "Estación Central",
    "Macul",
    "Lo Prado",
    "Pedro Aguirre Cerda",
    "Pudahuel",
    "El Bosque",
    "Vitacura",
    "La Pintana",
    "Puente Alto",
    "Las Condes",
    "Maipú",
    "San Bernardo",
    "Lo Barnechea",
    ];

    const COMUNAS_RURALES = [
    "Buin",
    "Calera de Tango",
    "Peñaflor",
    "Talagante",
    "Chicureo",
    "Padre Hurtado",
    "Valle Grande",
    "Colina",
    ];

    const formatearComunas = (comunas: string[]) =>
    comunas.length <= 1
        ? comunas.join("")
        : `${comunas.slice(0, -1).join(", ")} y ${comunas[comunas.length - 1]}`;

    export const ANTICIPACION_MIN = 60;

    export const esHoy = (fecha: Date | null) => {
    if (!fecha) return false;
    const h = new Date();
    return (
        fecha.getFullYear() === h.getFullYear() &&
        fecha.getMonth() === h.getMonth() &&
        fecha.getDate() === h.getDate()
    );
    };

    export const horaMinimaHoy = (anticipacionMin = 0) => {
    const ahora = new Date();
    const limite = new Date(ahora.getTime() + anticipacionMin * 60000);
    // Si el margen cruza la medianoche, ya no queda ninguna hora hoy
    if (limite.getDate() !== ahora.getDate()) return "24:00";
    return `${String(limite.getHours()).padStart(2, "0")}:${String(limite.getMinutes()).padStart(2, "0")}`;
    };

    const FECHAS_TARIFA_REDUCIDA = [
    { dia: 18, mes: 11 }, // viernes 18 dic
    { dia: 23, mes: 11 }, // miércoles 23 dic
    ];

    export const calcularCostoEnvio = (
    metodo: MetodoEnvio | undefined,
    fecha: Date | null,
    ): number => {
    if (!metodo || !fecha) return 0;

    switch (metodo.value) {
        case "Delivery Santiago Urbano": {
        const reducida = FECHAS_TARIFA_REDUCIDA.some(
            (f) => f.dia === fecha.getDate() && f.mes === fecha.getMonth(),
        );
        return reducida ? 3500 : 5000;
        }
        case "Delivery a Comunas rurales":
        return 6800;
        default:
        return 0; // retiros, UberFlash, feria: sin costo
    }
    };

    export const METODOS_ENVIO: MetodoEnvio[] = [
    {
        value: "Retiro en domicilio Recoleta",
        label: "Retiro en domicilio (Recoleta)",
        horario: { desde: "11:00", hasta: "20:30" },
        etiquetaHora: "Hora de retiro",
    },
    {
        value: "Metro cerro blanco",
        label: "Metro Cerro Blanco",
        horario: { desde: "11:00", hasta: "20:30" },
        etiquetaHora: "Hora de retiro",
    },
    {
        value: "UberFlash Recoleta",
        label: "UberFlash a Recoleta",
        etiquetaHora: "Hora de envío de uber",
        horario: { desde: "11:00", hasta: "20:30" },
    },
    {
        value: "Domicilio Maipú La Farfana",
        label: "Domicilio Maipú (sector La Farfana)",
        horario: { desde: "11:00", hasta: "20:30" },
        etiquetaHora: "Hora de retiro",
        fechaMinima: new Date(2026, 11, 9), // 9 de diciembre de 2026
    },
    {
        value: "UberFlash Maipú",
        label: "UberFlash a Maipú",
        horario: { desde: "11:00", hasta: "17:00" },
        etiquetaHora: "Hora de envío de uber",
        fechaMinima: new Date(2026, 11, 9),
    },
    {
        value: "Feria navideña El Rosal",
        label: "Feria navideña (sector El Rosal)",
        horario: { desde: "19:00", hasta: "22:30" },
        etiquetaHora: "Hora de retiro",
        fechaMinima: new Date(2026, 11, 9),
    },
    {
        value: "Delivery Santiago Urbano",
        label: "Delivery Santiago Urbano",
        soloDiasHabiles: true,
        horario: { desde: "12:30", hasta: "21:30" },
        mensaje:
        "Delivery a todo Santiago urbano (lunes a viernes)\n" +
        "* Viernes 18 y miércoles 23 de diciembre: $3.500\n" +
        "* Otras fechas: $5.000\n\n" +
        `Comunas: ${formatearComunas(COMUNAS_SANTIAGO_URBANO)}.`,
        sinHora: true,
    },
    {
        value: "Delivery a Comunas rurales",
        label: "Delivery a Comunas rurales",
        diasPermitidos: [1, 4],
        horario: { desde: "12:30", hasta: "21:30" },
        mensaje:
        "Delivery a comunas rurales (SOLAMENTE LUNES Y JUEVES)\n" +
        "Valor: $6.800\n\n" +
        `Comunas: ${formatearComunas(COMUNAS_RURALES)}.`,
        sinHora: true,
    },
    ];

    export const obtenerMetodo = (value: string) =>
    METODOS_ENVIO.find((m) => m.value === value);

    export type ReglaFecha = {
    dia: number;
    mes: number; // 0-based: diciembre = 11
    metodosPermitidos: string[]; // deben coincidir con el `value` de METODOS_ENVIO
    horario: { desde: string; hasta: string };
    mensaje: string;
    };

    export const REGLAS_FECHA: ReglaFecha[] = [
    {
        dia: 24,
        mes: 11,
        metodosPermitidos: ["Domicilio Maipú La Farfana", "UberFlash Maipú"],
        horario: { desde: "10:00", hasta: "14:00" },
        mensaje:
        "El 24 de diciembre solo hay entregas en Maipú, de 10:00 a 14:00 hrs.",
    },
    ];

    export const obtenerReglaFecha = (fecha: Date | null) =>
    fecha
        ? REGLAS_FECHA.find(
            (r) => r.dia === fecha.getDate() && r.mes === fecha.getMonth(),
        )
        : undefined;

    export const metodoDisponibleEnFecha = (
    metodo: MetodoEnvio | undefined,
    fecha: Date | null,
    ) => {
    const regla = obtenerReglaFecha(fecha);
    if (!regla || !metodo) return true;
    return regla.metodosPermitidos.includes(metodo.value);
    };

    // Devuelve el rango horario válido según el método y la fecha elegida
    export const obtenerRangoHorario = (
    metodo: MetodoEnvio | undefined,
    fecha: Date | null,
    ) => {
    if (!metodo) return null;
    const regla = obtenerReglaFecha(fecha);
    if (regla && regla.metodosPermitidos.includes(metodo.value))
        return regla.horario;
    return metodo.horario ?? null;
    };

    export const diaPermitido = (metodo: MetodoEnvio | undefined, fecha: Date) => {
    if (!metodo) return true;
    const dia = fecha.getDay();
    if (metodo.soloDiasHabiles && (dia === 0 || dia === 6)) return false;
    if (metodo.diasPermitidos && !metodo.diasPermitidos.includes(dia))
        return false;
    return true;
    };

    export const fechaPermitida = (
    metodo: MetodoEnvio | undefined,
    fecha: Date,
    ) => {
    if (!metodo) return true;
    if (metodo.fechaMinima && fecha < metodo.fechaMinima) return false;
    if (!metodoDisponibleEnFecha(metodo, fecha)) return false;
    return diaPermitido(metodo, fecha);
    };

    // Genera las horas del día cada 30 min: "09:00", "09:30", ...
    export const generarHoras = (
    desde = "09:00",
    hasta = "23:00",
    pasoMin = 30,
    ) => {
    const aMin = (h: string) =>
        Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
    const horas: string[] = [];
    for (let m = aMin(desde); m <= aMin(hasta); m += pasoMin) {
        horas.push(
        `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`,
        );
    }
    return horas;
    };

    export const HORAS_DIA = generarHoras();

    export const horaDisponible = (
    hora: string,
    rango: { desde: string; hasta: string } | null,
    fecha: Date | null = null,
    anticipacionMin = 0,
    ) => {
    if (!rango) return false;
    if (hora < rango.desde || hora > rango.hasta) return false;
    if (esHoy(fecha) && hora < horaMinimaHoy(anticipacionMin)) return false;
    return true;
    };

export const comunasDeMetodo = (metodo?: MetodoEnvio): string[] => {
  if (metodo?.value === "Delivery Santiago Urbano") return COMUNAS_SANTIAGO_URBANO;
  if (metodo?.value === "Delivery a Comunas rurales") return COMUNAS_RURALES;
  return [];
};
