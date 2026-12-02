import { ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolEnum } from '../../usuarios/enums/rol.enum.js';
import type { ReporteTrazabilidadRepositorio } from '../domain/reporte-trazabilidad.js';
import { ReporteTrazabilidadService } from './reporte-trazabilidad.service.js';

describe('ReporteTrazabilidadService (RF-17)', () => {
  let service: ReporteTrazabilidadService;
  let mockRepo: ReporteTrazabilidadRepositorio;

  beforeEach(() => {
    mockRepo = {
      consultarTrazabilidad: vi.fn().mockResolvedValue({
        periodo: '2026-12',
        alcance: 'GLOBAL',
        totalDonacionesRecibidas: 2,
        pesoTotalRecibidoKg: 80,
        totalMovimientosUso: 3,
        totalDescartesRegistrados: 1,
        resumenPorUnidad: [{ unidadMedida: 'KG', recibido: 80, usado: 45, descartado: 5 }],
      }),
    };
    service = new ReporteTrazabilidadService(mockRepo);
  });

  it('debe consultar en alcance GLOBAL para COORDINADORA y PRESIDENTE_JAC sin marcas', async () => {
    const resCoord = await service.consultar('2026-12', 'coord-1', RolEnum.COORDINADORA);
    expect(resCoord.alcance).toBe('GLOBAL');
    expect(mockRepo.consultarTrazabilidad).toHaveBeenCalledWith({
      periodo: '2026-12',
      usuarioId: 'coord-1',
      alcance: 'GLOBAL',
    });

    await service.consultar('2026-12', 'jac-1', RolEnum.PRESIDENTE_JAC);
    expect(mockRepo.consultarTrazabilidad).toHaveBeenCalledWith({
      periodo: '2026-12',
      usuarioId: 'jac-1',
      alcance: 'GLOBAL',
    });
  });

  it('debe consultar en alcance PROPIO_DONANTE filtrado por usuario autenticado cuando es DONANTE', async () => {
    vi.mocked(mockRepo.consultarTrazabilidad).mockResolvedValueOnce({
      periodo: '2026-12',
      alcance: 'PROPIO_DONANTE',
      totalDonacionesRecibidas: 1,
      pesoTotalRecibidoKg: 30,
      totalMovimientosUso: 0,
      totalDescartesRegistrados: 0,
      resumenPorUnidad: [{ unidadMedida: 'KG', recibido: 30, usado: 0, descartado: 0 }],
    });

    const res = await service.consultar('2026-12', 'donante-uuid-9', RolEnum.DONANTE);

    expect(res.alcance).toBe('PROPIO_DONANTE');
    expect(res.totalDescartesRegistrados).toBe(0);
    expect(mockRepo.consultarTrazabilidad).toHaveBeenCalledWith({
      periodo: '2026-12',
      usuarioId: 'donante-uuid-9',
      alcance: 'PROPIO_DONANTE',
    });
  });

  it('debe rechazar con ForbiddenException (403) a roles no autorizados como VOLUNTARIO', async () => {
    await expect(
      service.consultar('2026-12', 'vol-1', RolEnum.VOLUNTARIO),
    ).rejects.toThrow(ForbiddenException);
    expect(mockRepo.consultarTrazabilidad).not.toHaveBeenCalled();
  });
});
