// Reintenta UNA vez una consulta de solo lectura si el fallo parece transitorio
// (5xx / timeout / sin respuesta), con una espera corta y aleatoria (jitter)
// para no golpear la base exactamente al mismo tiempo que otros clientes.
// No usar con inserts/updates: reintentar una escritura puede duplicar datos.

type RespuestaConEstado = {
    error: { message: string } | null;
    status?: number;
};

function esTransitorio(status: number | undefined) {
    return !status || status === 0 || status >= 500;
}

export async function conReintento<R extends RespuestaConEstado>(
    ejecutarConsulta: () => PromiseLike<R>
): Promise<R> {
    const intento1 = await ejecutarConsulta();
    if (!intento1.error || !esTransitorio(intento1.status)) {
        return intento1;
    }

    const espera = 500 + Math.random() * 1000;
    await new Promise((resolve) => setTimeout(resolve, espera));

    return ejecutarConsulta();
}
