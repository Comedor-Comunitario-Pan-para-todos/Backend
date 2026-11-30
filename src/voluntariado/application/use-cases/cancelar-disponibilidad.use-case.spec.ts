import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { CancelarDisponibilidadUseCase } from './cancelar-disponibilidad.use-case.js';
import { ConvocatoriaRepositoryPort } from '../../domain/ports/convocatoria-repository.port.js';
import { DisponibilidadVoluntarioRepositoryPort } from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { EstadoConvocatoriaEnum } from '../../enums/estado-convocatoria.enum.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('CancelarDisponibilidadUseCase', () => {
  let useCase: CancelarDisponibilidadUseCase;
  let convocatoriaRepo: ConvocatoriaRepositoryPort;
  let disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort;
  let usuarioRepo: UsuarioRepositoryPort;

  const mockDisponibilidad = {
    id: 'disp-uuid-1',
    convocatoriaId: 'conv-uuid-1',
    voluntarioUsuarioId: 'vol-uuid-1',
    estado: EstadoDisponibilidadEnum.POSTULADO,
    observaciones: 'Sin novedades',
  };

  const mockConvocatoria = {
    id: 'conv-uuid-1',
    fecha: '2026-12-05',
    cuposTotales: 3,
    cuposAsignados: 3,
    estado: EstadoConvocatoriaEnum.COMPLETA,
  };

  beforeEach(() => {
    convocatoriaRepo = {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue({ ...mockConvocatoria }),
      findByFechaAndFranja: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn().mockImplementation((id, data) =>
        Promise.resolve({
          ...mockConvocatoria,
          ...data,
        }),
      ),
    };

    disponibilidadRepo = {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue({ ...mockDisponibilidad }),
      findByConvocatoriaAndVoluntario: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn().mockImplementation((id, data) =>
        Promise.resolve({
          ...mockDisponibilidad,
          ...data,
        }),
      ),
    };

    usuarioRepo = {
      findById: vi.fn().mockResolvedValue({
        id: 'vol-uuid-1',
        rol: { nombre: RolEnum.VOLUNTARIO },
      }),
      findByEmail: vi.fn(),
      findAndPaginate: vi.fn(),
      save: vi.fn(),
      countCoordinadorasActivas: vi.fn(),
      findRolByNombre: vi.fn(),
    };

    useCase = new CancelarDisponibilidadUseCase(
      convocatoriaRepo,
      disponibilidadRepo,
      usuarioRepo,
    );
  });

  it('permite al voluntario cancelar su propia disponibilidad, decrece cupos y reabre la convocatoria', async () => {
    const resultado = await useCase.execute({
      disponibilidadId: 'disp-uuid-1',
      solicitanteUsuarioId: 'vol-uuid-1',
      motivo: 'Fuerza mayor',
    });

    expect(resultado).toBeDefined();
    expect(disponibilidadRepo.update).toHaveBeenCalledWith('disp-uuid-1', {
      estado: EstadoDisponibilidadEnum.CANCELADO,
      observaciones: 'Sin novedades | Cancelado: Fuerza mayor',
    });
    expect(convocatoriaRepo.update).toHaveBeenCalledWith('conv-uuid-1', {
      cuposAsignados: 2,
      estado: EstadoConvocatoriaEnum.ABIERTA,
    });
  });

  it('permite a una Coordinadora cancelar la disponibilidad de un voluntario', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue({
      id: 'coord-uuid-1',
      rol: { nombre: RolEnum.COORDINADORA },
    } as any);

    const resultado = await useCase.execute({
      disponibilidadId: 'disp-uuid-1',
      solicitanteUsuarioId: 'coord-uuid-1',
      motivo: 'Ajuste operativo de cuadrilla',
    });

    expect(resultado).toBeDefined();
    expect(disponibilidadRepo.update).toHaveBeenCalledWith(
      'disp-uuid-1',
      expect.objectContaining({
        estado: EstadoDisponibilidadEnum.CANCELADO,
      }),
    );
  });

  it('lanza ForbiddenException si otro voluntario intenta cancelar la postulación ajena', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue({
      id: 'otro-vol-id',
      rol: { nombre: RolEnum.VOLUNTARIO },
    } as any);

    await expect(
      useCase.execute({
        disponibilidadId: 'disp-uuid-1',
        solicitanteUsuarioId: 'otro-vol-id',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('lanza NotFoundException si la disponibilidad no existe', async () => {
    vi.mocked(disponibilidadRepo.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        disponibilidadId: 'disp-inexistente',
        solicitanteUsuarioId: 'vol-uuid-1',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('lanza BadRequestException si la disponibilidad ya se encuentra cancelada', async () => {
    vi.mocked(disponibilidadRepo.findById).mockResolvedValue({
      ...mockDisponibilidad,
      estado: EstadoDisponibilidadEnum.CANCELADO,
    });

    await expect(
      useCase.execute({
        disponibilidadId: 'disp-uuid-1',
        solicitanteUsuarioId: 'vol-uuid-1',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
