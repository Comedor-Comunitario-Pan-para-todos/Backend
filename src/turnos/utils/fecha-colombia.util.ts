/**
 * Utilidades para manejo de fecha y hora oficial en Colombia (America/Bogota, UTC-5).
 * Resuelve desalineaciones horarias durante horas nocturnas respecto a UTC (Refs #32).
 */

export function obtenerFechaHoyColombia(fechaReferencia?: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(
    fechaReferencia ?? new Date(),
  );
}

export function obtenerHoraActualColombia(fechaReferencia?: Date): string {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(fechaReferencia ?? new Date());
}
