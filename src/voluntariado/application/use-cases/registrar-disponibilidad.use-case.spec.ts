import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { RegistrarDisponibilidadUseCase } from './registrar-disponibilidad.use-case.js';
import { ConvocatoriaRepositoryPort } from '../../domain/ports/convocatoria-repository.port.js';
import { DisponibilidadVoluntarioRepositoryPort } from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { EstadoConvocatoriaEnum } from '../../enums/estado-convocatoria.enum.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { FranjaHorariaEnum } from '../../enums/franja-horaria.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('RegistrarDisponibilidadUseCase', () => {
  let useCase: RegistrarDisponibilidadUseCase;
  let convocatoriaRepo: ConvocatoriaRepositoryPort;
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

  const mockConvocatoria = {
    id: 'conv-uuid-1',
    fecha: '2026-12-05',
    franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
    cuposTotales: 3,
    cuposAsignados: 1,
    estado: EstadoConvocatoriaEnum.ABIERTA,
    creadoPorUsuarioId: 'coord-uuid-1',
  };

  const inputValido = {
    convocatoriaId: 'conv-uuid-1',
    voluntarioUsuarioId: 'vol-uuid-1',
    observaciones: 'Apoyo en cocina o servido',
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
      save: vi.fn().mockImplementation((data) =>
        Promise.resolve({
          id: 'disp-uuid-1',
          ...data,
          fechaRegistro: new Date(),
        }),
      ),
      findById: vi.fn(),
      findByConvocatoriaAndVoluntario: vi.fn().mockResolvedValue(null),
      findAll: vi.fn(),
      update: vi.fn().mockImplementation((id, data) =>
        Promise.resolve({
          id,
          convocatoriaId: 'conv-uuid-1',
          voluntarioUsuarioId: 'vol-uuid-1',
          ...data,
        }),
      ),
    };

    usuarioRepo = {
      findById: vi.fn().mockResolvedValue(mockVoluntario),
      findByEmail: vi.fn(),
      findAndPaginate: vi.fn(),
      save: vi.fn(),
      countCoordinadorasActivas: vi.fn(),
      findRolByNombre: vi.fn(),
    };

    useCase = new RegistrarDisponibilidadUseCase(
      convocatoriaRepo,
      disponibilidadRepo,
      usuarioRepo,
    );
  });

  it('registra exitosamente la disponibilidad de un voluntario e incrementa cuposAsignados', async () => {
    const resultado = await useCase.execute(inputValido);

    expect(resultado).toBeDefined();
    expect(resultado.id).toBe('disp-uuid-1');
    expect(resultado.estado).toBe(EstadoDisponibilidadEnum.POSTULADO);
    expect(disponibilidadRepo.save).toHaveBeenCalledTimes(1);
    expect(convocatoriaRepo.update).toHaveBeenCalledWith('conv-uuid-1', {
      cuposAsignados: 2,
      estado: EstadoConvocatoriaEnum.ABIERTA,
    });
  });

  it('cambia el estado de la convocatoria a COMPLETA si se alcanza el cupo total', async () => {
    vi.mocked(convocatoriaRepo.findById).mockResolvedValue({
      ...mockConvocatoria,
      cuposTotales: 3,
      cuposAsignados: 2, // Con esta postulación llegará a 3
    });

    await useCase.execute(inputValido);

    expect(convocatoriaRepo.update).toHaveBeenCalledWith('conv-uuid-1', {
      cuposAsignados: 3,
      estado: EstadoConvocatoriaEnum.COMPLETA,
    });
  });

  it('lanza NotFoundException si el usuario voluntario no existe', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue(null);

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('lanza BadRequestException si el usuario voluntario está inactivo', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue({
      ...mockVoluntario,
      activo: false,
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('lanza NotFoundException si la convocatoria no existe', async () => {
    vi.mocked(convocatoriaRepo.findById).mockResolvedValue(null);

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('lanza BadRequestException si la convocatoria no está en estado ABIERTA', async () => {
    vi.mocked(convocatoriaRepo.findById).mockResolvedValue({
      ...mockConvocatoria,
      estado: EstadoConvocatoriaEnum.CERRADA,
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('lanza BadRequestException si los cupos ya están llenos', async () => {
    vi.mocked(convocatoriaRepo.findById).mockResolvedValue({
      ...mockConvocatoria,
      cuposTotales: 3,
      cuposAsignados: 3,
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('lanza ConflictException si el voluntario ya tiene postulación activa en la convocatoria', async () => {
    vi.mocked(disponibilidadRepo.findByConvocatoriaAndVoluntario).mockResolvedValue({
      id: 'disp-existente',
      convocatoriaId: 'conv-uuid-1',
      voluntarioUsuarioId: 'vol-uuid-1',
      estado: EstadoDisponibilidadEnum.POSTULADO,
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      ConflictException,
    );
  });

  it('reactiva la postulación si previamente estaba en estado CANCELADO', async () => {
    vi.mocked(disponibilidadRepo.findByConvocatoriaAndVoluntario).mockResolvedValue({
      id: 'disp-cancelada',
      convocatoriaId: 'conv-uuid-1',
      voluntarioUsuarioId: 'vol-uuid-1',
      estado: EstadoDisponibilidadEnum.CANCELADO,
      observaciones: 'Cancelación previa',
    });

    const resultado = await useCase.execute(inputValido);

    expect(disponibilidadRepo.update).toHaveBeenCalledWith('disp-cancelada', {
      estado: EstadoDisponibilidadEnum.POSTULADO,
      observaciones: 'Apoyo en cocina o servido',
    });
    expect(convocatoriaRepo.update).toHaveBeenCalledWith('conv-uuid-1', {
      cuposAsignados: 2,
      estado: EstadoConvocatoriaEnum.ABIERTA,
    });
    expect(resultado).toBeDefined();
  });
});
