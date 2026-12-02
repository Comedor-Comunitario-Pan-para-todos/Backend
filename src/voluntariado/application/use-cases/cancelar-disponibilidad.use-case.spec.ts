import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { CancelarDisponibilidadUseCase } from './cancelar-disponibilidad.use-case.js';
import { DisponibilidadVoluntarioRepositoryPort } from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('CancelarDisponibilidadUseCase', () => {
  let useCase: CancelarDisponibilidadUseCase;
  let disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort;
  let usuarioRepo: UsuarioRepositoryPort;

  const mockDisponibilidad = {
    id: 'disp-uuid-1',
    convocatoriaId: 'conv-uuid-1',
    voluntarioUsuarioId: 'vol-uuid-1',
    estado: EstadoDisponibilidadEnum.POSTULADO,
    observaciones: 'Sin novedades',
  };

  beforeEach(() => {
    disponibilidadRepo = {
      save: vi.fn(),
      findById: vi.fn().mockResolvedValue({ ...mockDisponibilidad }),
      findByConvocatoriaAndVoluntario: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
      registrarConCupoAtomico: vi.fn(),
      cancelarConCupoAtomico: vi.fn().mockImplementation((input) =>
        Promise.resolve({
          ...mockDisponibilidad,
          estado: EstadoDisponibilidadEnum.CANCELADO,
          observaciones: input.observacionActualizada,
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

    useCase = new CancelarDisponibilidadUseCase(disponibilidadRepo, usuarioRepo);
  });

  it('permite al voluntario cancelar su disponibilidad con motivo y delega la liberación atómica', async () => {
    const resultado = await useCase.execute({
      disponibilidadId: 'disp-uuid-1',
      solicitanteUsuarioId: 'vol-uuid-1',
      motivo: 'Fuerza mayor',
    });

    expect(resultado).toBeDefined();
    expect(disponibilidadRepo.cancelarConCupoAtomico).toHaveBeenCalledWith({
      disponibilidadId: 'disp-uuid-1',
      observacionActualizada: 'Sin novedades | Cancelado: Fuerza mayor',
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
    expect(disponibilidadRepo.cancelarConCupoAtomico).toHaveBeenCalled();
  });

  it('lanza BadRequestException si el motivo está vacío o supera 200 caracteres', async () => {
    await expect(
      useCase.execute({
        disponibilidadId: 'disp-uuid-1',
        solicitanteUsuarioId: 'vol-uuid-1',
        motivo: '   ',
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      useCase.execute({
        disponibilidadId: 'disp-uuid-1',
        solicitanteUsuarioId: 'vol-uuid-1',
        motivo: 'A'.repeat(201),
      }),
    ).rejects.toThrow(BadRequestException);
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
        motivo: 'Motivo válido',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('lanza NotFoundException si la disponibilidad no existe', async () => {
    vi.mocked(disponibilidadRepo.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        disponibilidadId: 'disp-inexistente',
        solicitanteUsuarioId: 'vol-uuid-1',
        motivo: 'Motivo válido',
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
        motivo: 'Motivo válido',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
