import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RegistrarDisponibilidadUseCase } from './registrar-disponibilidad.use-case.js';
import { DisponibilidadVoluntarioRepositoryPort } from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('RegistrarDisponibilidadUseCase', () => {
  let useCase: RegistrarDisponibilidadUseCase;
  let disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort;
  let usuarioRepo: UsuarioRepositoryPort;

  const mockVoluntario = {
    id: 'vol-uuid-1',
    nombreCompleto: 'Carlos Sánchez',
    email: 'carlos@voluntarios.org',
    activo: true,
    rol: {
      id: 3,
      nombre: RolEnum.VOLUNTARIO,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const inputValido = {
    convocatoriaId: 'conv-uuid-1',
    voluntarioUsuarioId: 'vol-uuid-1',
    observaciones: 'Apoyo en cocina o servido',
  };

  beforeEach(() => {
    disponibilidadRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByConvocatoriaAndVoluntario: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
      registrarConCupoAtomico: vi.fn().mockImplementation((data) =>
        Promise.resolve({
          id: 'disp-uuid-1',
          ...data,
          estado: EstadoDisponibilidadEnum.POSTULADO,
          fechaRegistro: new Date(),
        }),
      ),
      cancelarConCupoAtomico: vi.fn(),
    };

    usuarioRepo = {
      findById: vi.fn().mockResolvedValue(mockVoluntario),
      findByEmail: vi.fn(),
      findAndPaginate: vi.fn(),
      save: vi.fn(),
      countCoordinadorasActivas: vi.fn(),
      findRolByNombre: vi.fn(),
    };

    useCase = new RegistrarDisponibilidadUseCase(disponibilidadRepo, usuarioRepo);
  });

  it('registra exitosamente la disponibilidad delegando en la transacción atómica de cupos', async () => {
    const resultado = await useCase.execute(inputValido);

    expect(resultado).toBeDefined();
    expect(resultado.id).toBe('disp-uuid-1');
    expect(resultado.estado).toBe(EstadoDisponibilidadEnum.POSTULADO);
    expect(disponibilidadRepo.registrarConCupoAtomico).toHaveBeenCalledWith({
      convocatoriaId: 'conv-uuid-1',
      voluntarioUsuarioId: 'vol-uuid-1',
      observaciones: 'Apoyo en cocina o servido',
    });
  });

  it('lanza NotFoundException si el usuario voluntario no existe', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue(null);

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      NotFoundException,
    );
    expect(disponibilidadRepo.registrarConCupoAtomico).not.toHaveBeenCalled();
  });

  it('lanza BadRequestException si el usuario voluntario está inactivo', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue({
      ...mockVoluntario,
      activo: false,
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      BadRequestException,
    );
    expect(disponibilidadRepo.registrarConCupoAtomico).not.toHaveBeenCalled();
  });
});
