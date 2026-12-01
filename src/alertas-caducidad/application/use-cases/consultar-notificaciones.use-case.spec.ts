import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NotificacionCaducidadModel,
  TipoNotificacionCaducidadEnum,
} from '../../domain/models/notificacion-caducidad.model.js';
import type { NotificacionCaducidadRepositoryPort } from '../../domain/ports/notificacion-caducidad-repository.port.js';
import { ConsultarNotificacionesUseCase } from './consultar-notificaciones.use-case.js';

describe('ConsultarNotificacionesUseCase (RF-09)', () => {
  let useCase: ConsultarNotificacionesUseCase;
  let mockRepo: NotificacionCaducidadRepositoryPort;
  let notificacion: NotificacionCaducidadModel;

  beforeEach(() => {
    notificacion = new NotificacionCaducidadModel(
      'notif-uuid-1',
      'lote-uuid-1',
      'LOT-2026-LECH-0001',
      'Leche',
      TipoNotificacionCaducidadEnum.PROXIMO_A_VENCER,
      'Vence pronto',
      new Date('2026-12-05T12:00:00.000Z'),
      4,
      'COORDINADORA',
      false,
    );

    mockRepo = {
      save: vi.fn().mockImplementation((n: NotificacionCaducidadModel) => Promise.resolve(n)),
      findById: vi.fn().mockImplementation((id: string) =>
        Promise.resolve(id === 'notif-uuid-1' ? notificacion : null),
      ),
      existePorLoteYTipo: vi.fn(),
      search: vi.fn().mockResolvedValue({
        data: [notificacion],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      }),
    };

    useCase = new ConsultarNotificacionesUseCase(mockRepo);
  });

  it('debe consultar notificaciones paginadas con filtros', async () => {
    const res = await useCase.consultar({ leida: false, page: 1, limit: 10 });
    expect(res.data).toHaveLength(1);
    expect(mockRepo.search).toHaveBeenCalledWith({ leida: false, page: 1, limit: 10 });
  });

  it('debe marcar una notificación como leída registrando el usuario', async () => {
    const res = await useCase.marcarComoLeida('notif-uuid-1', 'coord-user-1');
    expect(res.leida).toBe(true);
    expect(res.leidaPorId).toBe('coord-user-1');
    expect(res.leidaEn).toBeInstanceOf(Date);
    expect(mockRepo.save).toHaveBeenCalledTimes(1);
  });

  it('debe lanzar NotFoundException si la notificación no existe', async () => {
    await expect(useCase.marcarComoLeida('inexistente', 'coord-user-1')).rejects.toThrow(
      NotFoundException,
    );
    expect(mockRepo.save).not.toHaveBeenCalled();
  });
});
