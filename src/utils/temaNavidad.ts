export const FECHA_LIMITE_PEDIDOS = "[FECHA LÍMITE]"

export const esTemporadaNavidena = (hoy: Date = new Date()): boolean => {
    if (import.meta.env.VITE_FORZAR_NAVIDAD === "true") return true
    return hoy.getMonth() === 11 && hoy.getDate() <= 26
}