import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PublicarConvocatoriaUseCase } from './publicar-convocatoria.use-case.js';
import { ConvocatoriaRepositoryPort } from '../../domain/ports/convocatoria-repository.port.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { FranjaHorariaEnum } from '../../enums/franja-horaria.enum.js';
import { EstadoConvocatoriaEnum } from '../../enums/estado-convocatoria.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('PublicarConvocatoriaUseCase', () => {
  let useCase: PublicarConvocatoriaUseCase;
  let convocatoriaRepo: ConvocatoriaRepositoryPort;
  let usuarioRepo: UsuarioRepositoryPort;

  const mockCoordinadora = {
    id: 'coord-uuid-1',
    nombreCompleto: 'Lucía Méndez',
    email: 'lucia@comedor.org',
    activo: true,
    rol: {
      id: 1,
      nombre: RolEnum.COORDINADORA,
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const inputValido = {
    fecha: '2026-12-05',
    franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
    cuposTotales: 5,
    creadoPorUsuarioId: 'coord-uuid-1',
  };

  beforeEach(() => {
    convocatoriaRepo = {
      save: vi.fn().mockImplementation((data) =>
        Promise.resolve({
          id: 'conv-uuid-1',
          ...data,
          creadoEn: new Date(),
        }),
      ),
      findById: vi.fn(),
      findByFechaAndFranja: vi.fn().mockResolvedValue(null),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    usuarioRepo = {
      findById: vi.fn().mockResolvedValue(mockCoordinadora),
      findByEmail: vi.fn(),
      findAndPaginate: vi.fn(),
      save: vi.fn(),
      countCoordinadorasActivas: vi.fn(),
      findRolByNombre: vi.fn(),
    };

    useCase = new PublicarConvocatoriaUseCase(convocatoriaRepo, usuarioRepo);
  });

  it('publica una convocatoria exitosamente con estado inicial ABIERTA y cuposAsignados en 0', async () => {
    const resultado = await useCase.execute(inputValido);

    expect(resultado).toBeDefined();
    expect(resultado.id).toBe('conv-uuid-1');
    expect(resultado.fecha).toBe('2026-12-05');
    expect(resultado.franjaHoraria).toBe(FranjaHorariaEnum.MEDIODIA_SERVICIO);
    expect(resultado.cuposTotales).toBe(5);
    expect(resultado.cuposAsignados).toBe(0);
    expect(resultado.estado).toBe(EstadoConvocatoriaEnum.ABIERTA);
    expect(convocatoriaRepo.save).toHaveBeenCalledTimes(1);
  });

  it('lanza BadRequestException si el formato de la fecha no es AAAA-MM-DD', async () => {
    await expect(
      useCase.execute({ ...inputValido, fecha: '05-12-2026' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('lanza BadRequestException si los cupos totales son menores o iguales a cero', async () => {
    await expect(
      useCase.execute({ ...inputValido, cuposTotales: 0 }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      useCase.execute({ ...inputValido, cuposTotales: -2 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('lanza NotFoundException si el usuario creador no existe en el sistema', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue(null);

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('lanza BadRequestException si el usuario creador se encuentra inactivo', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue({
      ...mockCoordinadora,
      activo: false,
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('lanza ConflictException si ya existe una convocatoria para la misma fecha y franja horaria', async () => {
    vi.mocked(convocatoriaRepo.findByFechaAndFranja).mockResolvedValue({
      id: 'otra-conv-id',
      fecha: '2026-12-05',
      franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
      cuposTotales: 4,
      cuposAsignados: 2,
      estado: EstadoConvocatoriaEnum.ABIERTA,
      creadoPorUsuarioId: 'coord-uuid-1',
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      ConflictException,
    );
  });
});
