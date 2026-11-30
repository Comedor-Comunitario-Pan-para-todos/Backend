import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MarcarAsistenciaUseCase } from './marcar-asistencia.use-case.js';
import { AsignacionTareaRepositoryPort } from '../../domain/ports/asignacion-tarea-repository.port.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { EstacionTrabajoEnum } from '../../enums/estacion-trabajo.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('MarcarAsistenciaUseCase', () => {
  let useCase: MarcarAsistenciaUseCase;
  let asignacionRepo: AsignacionTareaRepositoryPort;
  let usuarioRepo: UsuarioRepositoryPort;

  const mockCoordinadora = {
    id: 'coord-uuid-1',
    nombreCompleto: 'Lucía Méndez',
    activo: true,
    rol: { id: 1, nombre: RolEnum.COORDINADORA },
  };

  const mockAsignacion = {
    id: 'asig-uuid-1',
    disponibilidadId: 'disp-uuid-1',
    estacionTrabajo: EstacionTrabajoEnum.SERVIR_SALON,
    asistenciaConfirmada: false,
    checklistInduccionCompletado: false,
    notasDesempeno: null,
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
      findById: vi.fn().mockResolvedValue(mockCoordinadora),
      findByEmail: vi.fn(),
      findAndPaginate: vi.fn(),
      save: vi.fn(),
      countCoordinadorasActivas: vi.fn(),
      findRolByNombre: vi.fn(),
    };

    useCase = new MarcarAsistenciaUseCase(asignacionRepo, usuarioRepo);
  });

  it('permite a la coordinadora confirmar la asistencia y registrar notas', async () => {
    const resultado = await useCase.execute({
      asignacionId: 'asig-uuid-1',
      asistenciaConfirmada: true,
      notasDesempeno: 'Puntual y excelente desempeño',
      usuarioCoordinadoraId: 'coord-uuid-1',
    });

    expect(resultado).toBeDefined();
    expect(asignacionRepo.update).toHaveBeenCalledWith('asig-uuid-1', {
      asistenciaConfirmada: true,
      notasDesempeno: 'Puntual y excelente desempeño',
    });
  });

  it('lanza BadRequestException si el usuario coordinador no existe o está inactivo', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        asignacionId: 'asig-uuid-1',
        asistenciaConfirmada: true,
        usuarioCoordinadoraId: 'coord-inexistente',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('lanza NotFoundException si la asignación no existe', async () => {
    vi.mocked(asignacionRepo.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        asignacionId: 'asig-inexistente',
        asistenciaConfirmada: true,
        usuarioCoordinadoraId: 'coord-uuid-1',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
