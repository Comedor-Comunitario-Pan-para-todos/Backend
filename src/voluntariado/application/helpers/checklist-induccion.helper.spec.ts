import { describe, expect, it, vi } from 'vitest';
import type { InduccionRepositoryPort } from '../../../induccion/domain/ports/induccion-repository.port.js';
import type { AsignacionTareaModel } from '../../domain/models/asignacion-tarea.model.js';
import {
  enriquecerChecklistInduccion,
  haCompletadoChecklistInduccion,
} from './checklist-induccion.helper.js';

describe('checklist-induccion.helper', () => {
  const crearMockInduccionRepo = (
    modulosLeidos: string[],
  ): InduccionRepositoryPort => ({
    findAllModulosActivos: vi.fn().mockResolvedValue([
      { id: 'higiene', orden: 1, titulo: 'Higiene', minutosLectura: 2, puntos: [] },
      { id: 'trato-digno', orden: 2, titulo: 'Trato', minutosLectura: 2, puntos: [] },
      { id: 'alimentos', orden: 3, titulo: 'Alimentos', minutosLectura: 2, puntos: [] },
      { id: 'emergencias', orden: 4, titulo: 'Emergencias', minutosLectura: 3, puntos: [] },
    ]),
    findModuloActivoById: vi.fn(),
    findModulosLeidosByUsuario: vi.fn().mockResolvedValue(modulosLeidos),
    setProgresoModulo: vi.fn(),
  });

  it('retorna true cuando el voluntario completó todos los módulos activos', async () => {
    const repo = crearMockInduccionRepo([
      'higiene',
      'trato-digno',
      'alimentos',
      'emergencias',
    ]);

    const resultado = await haCompletadoChecklistInduccion(repo, 'vol-1');
    expect(resultado).toBe(true);
  });

  it('retorna false cuando al voluntario le faltan módulos por leer', async () => {
    const repo = crearMockInduccionRepo(['trato-digno']);

    const resultado = await haCompletadoChecklistInduccion(repo, 'vol-1');
    expect(resultado).toBe(false);
  });

  it('enriquece asignaciones consultando solo una vez por voluntario único', async () => {
    const repo = crearMockInduccionRepo([
      'higiene',
      'trato-digno',
      'alimentos',
      'emergencias',
    ]);

    const asignaciones = [
      {
        id: 'a1',
        checklistInduccionCompletado: false,
        disponibilidad: { voluntarioUsuarioId: 'vol-1' },
      },
      {
        id: 'a2',
        checklistInduccionCompletado: false,
        disponibilidad: { voluntarioUsuarioId: 'vol-1' },
      },
    ] as unknown as AsignacionTareaModel[];

    const res = await enriquecerChecklistInduccion(repo, asignaciones);

    expect(res[0].checklistInduccionCompletado).toBe(true);
    expect(res[1].checklistInduccionCompletado).toBe(true);
    expect(repo.findModulosLeidosByUsuario).toHaveBeenCalledTimes(1);
  });
});
