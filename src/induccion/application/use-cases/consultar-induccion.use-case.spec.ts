import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConsultarInduccionUseCase } from './consultar-induccion.use-case.js';
import { InduccionRepositoryPort } from '../../domain/ports/induccion-repository.port.js';
import { DEFAULT_MODULOS_INDUCCION } from '../../domain/seeds/induccion-default.seed.js';

describe('ConsultarInduccionUseCase (RF-15, HU-17)', () => {
  let useCase: ConsultarInduccionUseCase;
  let induccionRepo: InduccionRepositoryPort;

  beforeEach(() => {
    induccionRepo = {
      findAllModulosActivos: vi
        .fn()
        .mockResolvedValue([...DEFAULT_MODULOS_INDUCCION]),
      findModuloActivoById: vi.fn(),
      findModulosLeidosByUsuario: vi.fn().mockResolvedValue(['higiene']),
      setProgresoModulo: vi.fn(),
    };

    useCase = new ConsultarInduccionUseCase(induccionRepo);
  });

  it('debe retornar los módulos ordenados y el progreso del usuario en sesión', async () => {
    const res = await useCase.execute('user-uuid-1');

    expect(induccionRepo.findAllModulosActivos).toHaveBeenCalledTimes(1);
    expect(induccionRepo.findModulosLeidosByUsuario).toHaveBeenCalledWith(
      'user-uuid-1',
    );
    expect(res.modulos).toHaveLength(4);
    expect(res.modulos.map((m) => m.id)).toEqual([
      'higiene',
      'trato-digno',
      'alimentos',
      'emergencias',
    ]);
    expect(res.progreso).toEqual({ modulosLeidos: ['higiene'] });
  });

  it('debe filtrar módulos leídos que ya no existan en la guía y evitar duplicados', async () => {
    vi.mocked(induccionRepo.findModulosLeidosByUsuario).mockResolvedValueOnce([
      'higiene',
      'higiene',
      'tema-eliminado',
    ]);

    const res = await useCase.execute('user-uuid-1');

    expect(res.progreso.modulosLeidos).toEqual(['higiene']);
  });

  it('debe retornar listas vacías cuando todavía no hay temas configurados', async () => {
    vi.mocked(induccionRepo.findAllModulosActivos).mockResolvedValueOnce([]);
    vi.mocked(induccionRepo.findModulosLeidosByUsuario).mockResolvedValueOnce([
      'higiene',
    ]);

    const res = await useCase.execute('user-uuid-1');

    expect(res).toEqual({
      modulos: [],
      progreso: { modulosLeidos: [] },
    });
  });
});
