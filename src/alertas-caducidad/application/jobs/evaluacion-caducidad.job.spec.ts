import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EvaluarCaducidadLotesUseCase } from '../use-cases/evaluar-caducidad-lotes.use-case.js';
import { EvaluacionCaducidadJob } from './evaluacion-caducidad.job.js';

describe('EvaluacionCaducidadJob (RF-09)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('ejecuta tras el primer minuto, reprograma cada 12 horas y se detiene al cerrar', async () => {
    vi.useFakeTimers();
    const execute = vi.fn().mockResolvedValue({
      lotesEvaluados: 0,
      lotesBloqueados: 0,
      alertasPreventivasGeneradas: 0,
      alertasBloqueoGeneradas: 0,
    });
    const useCase = { execute } as unknown as EvaluarCaducidadLotesUseCase;
    const job = new EvaluacionCaducidadJob(useCase);

    try {
      job.onApplicationBootstrap();
      await vi.advanceTimersByTimeAsync(59_999);
      expect(execute).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(execute).toHaveBeenCalledTimes(1);

      await vi.advanceTimersByTimeAsync(12 * 60 * 60 * 1000);
      expect(execute).toHaveBeenCalledTimes(2);
    } finally {
      await job.onModuleDestroy();
    }

    await vi.advanceTimersByTimeAsync(12 * 60 * 60 * 1000);
    expect(execute).toHaveBeenCalledTimes(2);
  });
});
