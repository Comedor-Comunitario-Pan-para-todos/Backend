/**
 * Normaliza el nombre visible de un barrio colapsando espacios repetidos.
 */
export function normalizarNombreBarrio(nombre: string): string {
  return nombre.trim().replace(/\s+/g, ' ');
}

/**
 * Genera una clave canonica sin tildes, signos ni mayusculas para unificar variantes del mismo barrio.
 */
export function normalizarClaveBarrio(nombre: string): string {
  return normalizarNombreBarrio(nombre)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
