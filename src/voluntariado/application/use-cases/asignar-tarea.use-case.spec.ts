import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { AsignarTareaUseCase } from './asignar-tarea.use-case.js';
import { AsignacionTareaRepositoryPort } from '../../domain/ports/asignacion-tarea-repository.port.js';
import { DisponibilidadVoluntarioRepositoryPort } from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { EstacionTrabajoEnum } from '../../enums/estacion-trabajo.enum.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('AsignarTareaUseCase', () => {
  let useCase: AsignarTareaUseCase;
  let asignacionRepo: AsignacionTareaRepositoryPort;
  let disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort;
  let usuarioRepo: UsuarioRepositoryPort;

  const mockCoordinadora = {
    id: 'coord-uuid-1',
    nombreCompleto: 'Lucía Méndez',
    activo: true,
    rol: { id: 1, nombre: RolEnum.COORDINADORA },
  };

  const mockDisponibilidad = {
    id: 'disp-uuid-1',
    convocatoriaId: 'conv-uuid-1',
    voluntarioUsuarioId: 'vol-uuid-1',
    estado: EstadoDisponibilidadEnum.POSTULADO,
    observaciones: 'Listo para cualquier puesto',
  };

  const inputValido = {
    disponibilidadId: 'disp-uuid-1',
    estacionTrabajo: EstacionTrabajoEnum.CONTROL_REJA,
    notasDesempeno: 'Entrega de tiquetes de fila',
    coordinadoraUsuarioId: 'coord-uuid-1',
  };

  beforeEach(() => {
    asignacionRepo = {
      save: vi.fn().mockImplementation((data) =>
        Promise.resolve({
          id: 'asig-uuid-1',
          ...data,
          creadoEn: new Date(),
        }),
      ),
      findById: vi.fn(),
      findByDisponibilidadId: vi.fn().mockResolvedValue(null),
      findAll: vi.fn(),
      update: vi.fn(),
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
      registrarConCupoAtomico: vi.fn(),
      cancelarConCupoAtomico: vi.fn(),
    };

    usuarioRepo = {
      findById: vi.fn().mockResolvedValue(mockCoordinadora),
      findByEmail: vi.fn(),
      findAndPaginate: vi.fn(),
      save: vi.fn(),
      countCoordinadorasActivas: vi.fn(),
      findRolByNombre: vi.fn(),
    };

    useCase = new AsignarTareaUseCase(
      asignacionRepo,
      disponibilidadRepo,
      usuarioRepo,
    );
  });

  it('asigna exitosamente una estación de trabajo al voluntario y actualiza su estado a SELECCIONADO', async () => {
    const resultado = await useCase.execute(inputValido);

    expect(resultado).toBeDefined();
    expect(resultado.id).toBe('asig-uuid-1');
    expect(resultado.estacionTrabajo).toBe(EstacionTrabajoEnum.CONTROL_REJA);
    expect(resultado.asistenciaConfirmada).toBe(false);
    expect(resultado.checklistInduccionCompletado).toBe(false);
    expect(asignacionRepo.save).toHaveBeenCalledTimes(1);
    expect(disponibilidadRepo.update).toHaveBeenCalledWith('disp-uuid-1', {
      estado: EstadoDisponibilidadEnum.SELECCIONADO,
    });
  });

  it('lanza NotFoundException si la coordinadora que asigna la tarea no existe', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue(null);

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('lanza BadRequestException si la coordinadora está inactiva', async () => {
    vi.mocked(usuarioRepo.findById).mockResolvedValue({
      ...mockCoordinadora,
      activo: false,
    } as any);

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('lanza NotFoundException si la postulación de disponibilidad no existe', async () => {
    vi.mocked(disponibilidadRepo.findById).mockResolvedValue(null);

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('lanza ConflictException (409) si la postulación se encuentra cancelada', async () => {
    vi.mocked(disponibilidadRepo.findById).mockResolvedValue({
      ...mockDisponibilidad,
      estado: EstadoDisponibilidadEnum.CANCELADO,
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      ConflictException,
    );
  });

  it('lanza ConflictException si la disponibilidad ya tiene una estación de trabajo asignada (1:1)', async () => {
    vi.mocked(asignacionRepo.findByDisponibilidadId).mockResolvedValue({
      id: 'asig-existente',
      disponibilidadId: 'disp-uuid-1',
      estacionTrabajo: EstacionTrabajoEnum.LAVADO_MENAJE,
      asistenciaConfirmada: false,
      checklistInduccionCompletado: false,
    });

    await expect(useCase.execute(inputValido)).rejects.toThrow(
      ConflictException,
    );
  });
});
