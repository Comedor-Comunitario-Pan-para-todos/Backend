import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CancelarConvocatoriaUseCase } from './cancelar-convocatoria.use-case.js';
import { ConvocatoriaRepositoryPort } from '../../domain/ports/convocatoria-repository.port.js';
import { EstadoConvocatoriaEnum } from '../../enums/estado-convocatoria.enum.js';

describe('CancelarConvocatoriaUseCase', () => {
  let useCase: CancelarConvocatoriaUseCase;
  let convocatoriaRepo: ConvocatoriaRepositoryPort;

  beforeEach(() => {
    convocatoriaRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByFechaAndFranja: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
      cancelarAtomico: vi.fn().mockResolvedValue({
        id: 'conv-1',
        estado: EstadoConvocatoriaEnum.CANCELADA,
        cuposAsignados: 0,
      }),
    };

    useCase = new CancelarConvocatoriaUseCase(convocatoriaRepo);
  });

  it('delega la cancelación atómica en el repositorio', async () => {
    const res = await useCase.execute('conv-1');

    expect(convocatoriaRepo.cancelarAtomico).toHaveBeenCalledWith('conv-1');
    expect(res.estado).toBe(EstadoConvocatoriaEnum.CANCELADA);
    expect(res.cuposAsignados).toBe(0);
  });
});
