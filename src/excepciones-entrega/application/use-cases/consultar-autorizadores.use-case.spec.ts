import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConsultarAutorizadoresUseCase } from './consultar-autorizadores.use-case.js';
import { UsuarioRepositoryPort } from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

describe('ConsultarAutorizadoresUseCase', () => {
  let useCase: ConsultarAutorizadoresUseCase;
  let usuarioRepo: UsuarioRepositoryPort;

  const mockCoordinadoras = [
    {
      id: 'coord-1',
      nombreCompleto: 'Ana Martínez',
      email: 'ana@panparatodos.org',
      activo: true,
      rol: { id: 1, nombre: RolEnum.COORDINADORA },
    },
    {
      id: 'coord-2',
      nombreCompleto: 'Beatriz Gómez',
      email: 'beatriz@panparatodos.org',
      activo: true,
      rol: { id: 1, nombre: RolEnum.COORDINADORA },
    },
  ];

  beforeEach(() => {
    usuarioRepo = {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      findAndPaginate: vi.fn().mockResolvedValue({
        data: mockCoordinadoras,
        meta: { total: 2, pagina: 1, limite: 100, totalPaginas: 1 },
      }),
      save: vi.fn(),
      countCoordinadorasActivas: vi.fn(),
      findRolByNombre: vi.fn(),
    };

    useCase = new ConsultarAutorizadoresUseCase(usuarioRepo);
  });

  it('debe retornar lista minimizada de coordinadoras activas sin exponer emails', async () => {
    const res = await useCase.execute();

    expect(usuarioRepo.findAndPaginate).toHaveBeenCalledWith({
      pagina: 1,
      limite: 100,
      rol: RolEnum.COORDINADORA,
      activo: true,
    });

    expect(res).toEqual([
      { id: 'coord-1', nombreCompleto: 'Ana Martínez' },
      { id: 'coord-2', nombreCompleto: 'Beatriz Gómez' },
    ]);
    expect((res[0] as any).email).toBeUndefined();
  });
});
