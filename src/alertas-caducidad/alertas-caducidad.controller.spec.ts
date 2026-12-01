import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AlertasCaducidadController } from './alertas-caducidad.controller.js';
import type { ConsultarNotificacionesUseCase } from './application/use-cases/consultar-notificaciones.use-case.js';
import type { EvaluarCaducidadLotesUseCase } from './application/use-cases/evaluar-caducidad-lotes.use-case.js';
import {
  NotificacionCaducidadModel,
  TipoNotificacionCaducidadEnum,
} from './domain/models/notificacion-caducidad.model.js';

describe('AlertasCaducidadController (RF-09)', () => {
  let controller: AlertasCaducidadController;
  let mockConsultar: ConsultarNotificacionesUseCase;
  let mockEvaluar: EvaluarCaducidadLotesUseCase;

  beforeEach(() => {
    mockConsultar = {
      consultar: vi.fn().mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 1,
      }),
      marcarComoLeida: vi.fn().mockResolvedValue(
        new NotificacionCaducidadModel(
          'notif-1',
          'lote-1',
          'LOT-001',
          'Leche',
          TipoNotificacionCaducidadEnum.LOTE_BLOQUEADO,
          'Bloqueado',
          new Date('2026-12-01'),
          0,
          'COORDINADORA',
          true,
          'coord-1',
          new Date(),
        ),
      ),
    } as unknown as ConsultarNotificacionesUseCase;

    mockEvaluar = {
      execute: vi.fn().mockResolvedValue({
        lotesEvaluados: 3,
        lotesBloqueados: 1,
        alertasPreventivasGeneradas: 1,
        alertasBloqueoGeneradas: 1,
      }),
    } as unknown as EvaluarCaducidadLotesUseCase;

    controller = new AlertasCaducidadController(mockConsultar, mockEvaluar);
  });

  it('debe consultar notificaciones aplicando filtros de query', async () => {
    const res = await controller.consultarNotificaciones({ leida: false, page: 1, limit: 10 });
    expect(res.total).toBe(0);
    expect(mockConsultar.consultar).toHaveBeenCalledWith({ leida: false, page: 1, limit: 10 });
  });

  it('debe marcar una notificación como leída usando el ID del usuario autenticado', async () => {
    const res = await controller.marcarComoLeida('notif-1', { user: { id: 'coord-1' } });
    expect(res.leida).toBe(true);
    expect(mockConsultar.marcarComoLeida).toHaveBeenCalledWith('notif-1', 'coord-1');
  });

  it('debe permitir ejecutar la evaluación manual de caducidad', async () => {
    const res = await controller.evaluarCaducidadManual();
    expect(res.lotesBloqueados).toBe(1);
    expect(mockEvaluar.execute).toHaveBeenCalledTimes(1);
  });
});
