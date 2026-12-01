    export type MetodoEnvio = {
    value: string;
    label: string;
    horario?: { desde: string; hasta: string };
    // Horarios que reemplazan al normal en un día puntual (mes 0-based: diciembre = 11)
    horariosEspeciales?: {
        dia: number;
        mes: number;
        desde: string;
        hasta: string;
    }[];
    fechaMinima?: Date;
    soloDiasHabiles?: boolean; // lunes a viernes
    mensaje?: string;
    etiquetaHora?: string;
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
        horariosEspeciales: [{ dia: 24, mes: 11, desde: "12:00", hasta: "16:00" }],
        fechaMinima: new Date(2026, 11, 9),
    },
    {
        value: "Delivery",
        label: "Delivery",
        soloDiasHabiles: true,
        horario: { desde: "12:30", hasta: "21:30" },
        mensaje:
        "Delivery a todo Santiago urbano (lunes a viernes)\n* Viernes 18 y miércoles 23 de diciembre: $3.500\n* Otras fechas: $5.000",
    },
    ];

    export const obtenerMetodo = (value: string) =>
    METODOS_ENVIO.find((m) => m.value === value);

    // Devuelve el rango horario válido según el método y la fecha elegida
    export const obtenerRangoHorario = (
    metodo: MetodoEnvio | undefined,
    fecha: Date | null,
    ) => {
    if (!metodo) return null;
    if (fecha) {
        const especial = metodo.horariosEspeciales?.find(
        (h) => h.dia === fecha.getDate() && h.mes === fecha.getMonth(),
        );
        if (especial) return { desde: especial.desde, hasta: especial.hasta };
    }
    return metodo.horario ?? null;
    };

    export const fechaPermitida = (
    metodo: MetodoEnvio | undefined,
    fecha: Date,
    ) => {
    if (!metodo) return true;
    if (metodo.fechaMinima && fecha < metodo.fechaMinima) return false;
    if (metodo.soloDiasHabiles && (fecha.getDay() === 0 || fecha.getDay() === 6))
        return false;
    return true;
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
    ) => !!rango && hora >= rango.desde && hora <= rango.hasta;
