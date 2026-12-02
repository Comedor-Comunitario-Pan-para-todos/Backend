import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ActualizarProgresoInduccionUseCase } from './actualizar-progreso-induccion.use-case.js';
import { InduccionRepositoryPort } from '../../domain/ports/induccion-repository.port.js';
import { DEFAULT_MODULOS_INDUCCION } from '../../domain/seeds/induccion-default.seed.js';

describe('ActualizarProgresoInduccionUseCase (RF-15, HU-17)', () => {
  let useCase: ActualizarProgresoInduccionUseCase;
  let induccionRepo: InduccionRepositoryPort;

  beforeEach(() => {
    induccionRepo = {
      findAllModulosActivos: vi
        .fn()
        .mockResolvedValue([...DEFAULT_MODULOS_INDUCCION]),
      findModuloActivoById: vi.fn().mockImplementation((id: string) =>
        Promise.resolve(
          DEFAULT_MODULOS_INDUCCION.find((m) => m.id === id) ?? null,
        ),
      ),
      findModulosLeidosByUsuario: vi.fn(),
      setProgresoModulo: vi.fn().mockResolvedValue(['higiene', 'trato-digno']),
    };

    useCase = new ActualizarProgresoInduccionUseCase(induccionRepo);
  });

  it('debe marcar un tema existente como leído y retornar el progreso actualizado', async () => {
    const res = await useCase.execute({
      usuarioId: 'user-uuid-1',
      moduloId: 'trato-digno',
      leido: true,
    });

    expect(induccionRepo.findModuloActivoById).toHaveBeenCalledWith(
      'trato-digno',
    );
    expect(induccionRepo.setProgresoModulo).toHaveBeenCalledWith(
      'user-uuid-1',
      'trato-digno',
      true,
    );
    expect(res).toEqual({ modulosLeidos: ['higiene', 'trato-digno'] });
  });

  it('debe desmarcar un tema cuando leido es false', async () => {
    vi.mocked(induccionRepo.setProgresoModulo).mockResolvedValueOnce([
      'higiene',
    ]);

    const res = await useCase.execute({
      usuarioId: 'user-uuid-1',
      moduloId: 'trato-digno',
      leido: false,
    });

    expect(induccionRepo.setProgresoModulo).toHaveBeenCalledWith(
      'user-uuid-1',
      'trato-digno',
      false,
    );
    expect(res).toEqual({ modulosLeidos: ['higiene'] });
  });

  it('debe ser idempotente sin duplicar módulos si se marca dos veces el mismo tema', async () => {
    vi.mocked(induccionRepo.setProgresoModulo).mockResolvedValueOnce([
      'higiene',
      'higiene',
    ]);

    const res = await useCase.execute({
      usuarioId: 'user-uuid-1',
      moduloId: 'higiene',
      leido: true,
    });

    expect(res.modulosLeidos).toEqual(['higiene']);
  });

  it('debe lanzar NotFoundException (404) si el tema no existe', async () => {
    await expect(
      useCase.execute({
        usuarioId: 'user-uuid-1',
        moduloId: 'tema-inexistente',
        leido: true,
      }),
    ).rejects.toThrow(NotFoundException);
    expect(induccionRepo.setProgresoModulo).not.toHaveBeenCalled();
  });
});
