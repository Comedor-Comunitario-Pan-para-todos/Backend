import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { ActualizarAsignacionUseCase } from './actualizar-asignacion.use-case.js';
import { AsignacionTareaRepositoryPort } from '../../domain/ports/asignacion-tarea-repository.port.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { EstacionTrabajoEnum } from '../../enums/estacion-trabajo.enum.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('ActualizarAsignacionUseCase', () => {
  let useCase: ActualizarAsignacionUseCase;
  let asignacionRepo: AsignacionTareaRepositoryPort;
  let usuarioRepo: UsuarioRepositoryPort;

  const mockAsignacion = {
    id: 'asig-uuid-1',
    disponibilidadId: 'disp-uuid-1',
    estacionTrabajo: EstacionTrabajoEnum.CONTROL_REJA,
    asistenciaConfirmada: false,
    checklistInduccionCompletado: false,
    disponibilidad: {
      id: 'disp-uuid-1',
      convocatoriaId: 'conv-uuid-1',
      voluntarioUsuarioId: 'vol-uuid-1',
      estado: EstadoDisponibilidadEnum.SELECCIONADO,
    },
  };

  beforeEach(() => {
    asignacionRepo = {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue({ ...mockAsignacion }),
      findByDisponibilidadId: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn().mockImplementation((id, data) =>
        Promise.resolve({
          ...mockAsignacion,
          ...data,
        }),
      ),
    };

    usuarioRepo = {
      findById: vi.fn().mockResolvedValue({
        id: 'coord-uuid-1',
        activo: true,
        rol: { nombre: RolEnum.COORDINADORA },
      }),
      findByEmail: vi.fn(),
      findAndPaginate: vi.fn(),
      save: vi.fn(),
      countCoordinadorasActivas: vi.fn(),
      findRolByNombre: vi.fn(),
    };

    useCase = new ActualizarAsignacionUseCase(asignacionRepo, usuarioRepo);
  });

  it('cambia la estación de trabajo de una asignación existente', async () => {
    const res = await useCase.execute({
      asignacionId: 'asig-uuid-1',
      estacionTrabajo: EstacionTrabajoEnum.SERVIR_SALON,
      notasDesempeno: 'Cambio operativo',
      coordinadoraUsuarioId: 'coord-uuid-1',
    });

    expect(asignacionRepo.update).toHaveBeenCalledWith('asig-uuid-1', {
      estacionTrabajo: EstacionTrabajoEnum.SERVIR_SALON,
      notasDesempeno: 'Cambio operativo',
    });
    expect(res.estacionTrabajo).toBe(EstacionTrabajoEnum.SERVIR_SALON);
  });

  it('lanza NotFoundException si la asignación no existe', async () => {
    vi.mocked(asignacionRepo.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        asignacionId: 'asig-inexistente',
        estacionTrabajo: EstacionTrabajoEnum.LAVADO_MENAJE,
        coordinadoraUsuarioId: 'coord-uuid-1',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('lanza ConflictException si la disponibilidad asociada fue cancelada', async () => {
    vi.mocked(asignacionRepo.findById).mockResolvedValue({
      ...mockAsignacion,
      disponibilidad: {
        ...mockAsignacion.disponibilidad,
        estado: EstadoDisponibilidadEnum.CANCELADO,
      },
    });

    await expect(
      useCase.execute({
        asignacionId: 'asig-uuid-1',
        estacionTrabajo: EstacionTrabajoEnum.LAVADO_MENAJE,
        coordinadoraUsuarioId: 'coord-uuid-1',
      }),
    ).rejects.toThrow(ConflictException);
  });
});
