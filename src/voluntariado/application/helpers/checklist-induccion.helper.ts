import type { InduccionRepositoryPort } from '../../../induccion/domain/ports/induccion-repository.port.js';
import type { AsignacionTareaModel } from '../../domain/models/asignacion-tarea.model.js';

/**
 * Determina si un voluntario completó todos los módulos activos de inducción (RF-15).
 * Retorna `undefined` cuando no se inyecta repositorio de inducción o falta el usuario.
 */
export async function haCompletadoChecklistInduccion(
  induccionRepo: InduccionRepositoryPort | undefined,
  voluntarioUsuarioId: string | undefined,
): Promise<boolean | undefined> {
  if (!induccionRepo || !voluntarioUsuarioId) return undefined;

  const modulosActivos = await induccionRepo.findAllModulosActivos();
  if (modulosActivos.length === 0) return true;

  const leidos = new Set(
    await induccionRepo.findModulosLeidosByUsuario(voluntarioUsuarioId),
  );
  return modulosActivos.every((modulo) => leidos.has(modulo.id));
}

/**
 * Sincroniza `checklistInduccionCompletado` en tiempo real sobre una lista de asignaciones.
 */
export async function enriquecerChecklistInduccion(
  induccionRepo: InduccionRepositoryPort | undefined,
  asignaciones: AsignacionTareaModel[],
): Promise<AsignacionTareaModel[]> {
  if (!induccionRepo || asignaciones.length === 0) return asignaciones;

  const modulosActivos = await induccionRepo.findAllModulosActivos();
  const porVoluntario = new Map<string, boolean>();

  for (const asignacion of asignaciones) {
    const voluntarioId = asignacion.disponibilidad?.voluntarioUsuarioId;
    if (!voluntarioId) continue;

    if (!porVoluntario.has(voluntarioId)) {
      if (modulosActivos.length === 0) {
        porVoluntario.set(voluntarioId, true);
      } else {
        const leidos = new Set(
          await induccionRepo.findModulosLeidosByUsuario(voluntarioId),
        );
        porVoluntario.set(
          voluntarioId,
          modulosActivos.every((modulo) => leidos.has(modulo.id)),
        );
      }
    }

    asignacion.checklistInduccionCompletado =
      porVoluntario.get(voluntarioId) ?? false;
  }

  return asignaciones;
}
