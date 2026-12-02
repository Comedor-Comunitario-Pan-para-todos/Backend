import { ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InduccionController } from './induccion.controller.js';
import { ConsultarInduccionUseCase } from './application/use-cases/consultar-induccion.use-case.js';
import { ActualizarProgresoInduccionUseCase } from './application/use-cases/actualizar-progreso-induccion.use-case.js';
import { DEFAULT_MODULOS_INDUCCION } from './domain/seeds/induccion-default.seed.js';
import { ROLES_KEY } from '../auth/decorators/roles.decorator.js';
import { RolEnum } from '../usuarios/enums/rol.enum.js';
import { ActualizarProgresoInduccionDto } from './dto/actualizar-progreso-induccion.dto.js';

describe('InduccionController (RF-15)', () => {
  let controller: InduccionController;
  let consultarUseCase: ConsultarInduccionUseCase;
  let actualizarUseCase: ActualizarProgresoInduccionUseCase;

  beforeEach(() => {
    consultarUseCase = {
      execute: vi.fn().mockResolvedValue({
        modulos: [...DEFAULT_MODULOS_INDUCCION],
        progreso: { modulosLeidos: ['higiene'] },
      }),
    } as unknown as ConsultarInduccionUseCase;

    actualizarUseCase = {
      execute: vi.fn().mockResolvedValue({
        modulosLeidos: ['higiene', 'trato-digno'],
      }),
    } as unknown as ActualizarProgresoInduccionUseCase;

    controller = new InduccionController(consultarUseCase, actualizarUseCase);
  });

  it('debe permitir acceso únicamente a COORDINADORA y VOLUNTARIO', () => {
    const reflector = new Reflector();
    const roles = reflector.get<RolEnum[]>(ROLES_KEY, InduccionController);
    expect(roles).toEqual([RolEnum.COORDINADORA, RolEnum.VOLUNTARIO]);
  });

  it('GET /induccion debe delegar en ConsultarInduccionUseCase usando el usuario del token', async () => {
    const res = await controller.consultar({ user: { id: 'vol-uuid-1' } });

    expect(consultarUseCase.execute).toHaveBeenCalledWith('vol-uuid-1');
    expect(res.modulos).toHaveLength(4);
    expect(res.progreso).toEqual({ modulosLeidos: ['higiene'] });
  });

  it('PATCH /induccion/progreso debe delegar en ActualizarProgresoInduccionUseCase usando el usuario del token', async () => {
    const res = await controller.actualizarProgreso(
      { moduloId: 'trato-digno', leido: true },
      { user: { id: 'vol-uuid-1' } },
    );

    expect(actualizarUseCase.execute).toHaveBeenCalledWith({
      usuarioId: 'vol-uuid-1',
      moduloId: 'trato-digno',
      leido: true,
    });
    expect(res).toEqual({ modulosLeidos: ['higiene', 'trato-digno'] });
  });

  it('debe rechazar con 400 (ValidationPipe) si falta moduloId, leido no es booleano o hay campos extra', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    });

    await expect(
      pipe.transform(
        { leido: true },
        { type: 'body', metatype: ActualizarProgresoInduccionDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { moduloId: 'higiene', leido: 'si' },
        { type: 'body', metatype: ActualizarProgresoInduccionDto },
      ),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { moduloId: 'higiene', leido: true, campoDesconocido: 123 },
        { type: 'body', metatype: ActualizarProgresoInduccionDto },
      ),
    ).rejects.toThrow();
  });
});
