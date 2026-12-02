import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolEnum } from '../usuarios/enums/rol.enum.js';
import type { ReporteGestionService } from './application/reporte-gestion.service.js';
import type { ReporteTrazabilidadService } from './application/reporte-trazabilidad.service.js';
import { ReportesController } from './reportes.controller.js';

describe('ReportesController (RF-16 y RF-17)', () => {
  let controller: ReportesController;
  let mockGestionService: ReporteGestionService;
  let mockTrazabilidadService: ReporteTrazabilidadService;

  beforeEach(() => {
    mockGestionService = {
      consultar: vi.fn().mockResolvedValue({ periodo: '2026-12' }),
    } as unknown as ReporteGestionService;

    mockTrazabilidadService = {
      consultar: vi.fn().mockResolvedValue({
        periodo: '2026-12',
        alcance: 'GLOBAL',
        totalDonacionesRecibidas: 2,
        pesoTotalRecibidoKg: 50,
        totalMovimientosUso: 1,
        totalDescartesRegistrados: 1,
        resumenPorUnidad: [],
      }),
    } as unknown as ReporteTrazabilidadService;

    controller = new ReportesController(mockGestionService, mockTrazabilidadService);
  });

  it('debe delegar la consulta de gestión al servicio con el usuario autenticado', async () => {
    await controller.consultar({ periodo: '2026-12' }, { user: { id: 'coord-1' } });
    expect(mockGestionService.consultar).toHaveBeenCalledWith('2026-12', 'coord-1');
  });

  it('debe delegar el reporte de trazabilidad extrayendo id y rol del usuario', async () => {
    const res = await controller.consultarTrazabilidad(
      { periodo: '2026-12' },
      { user: { id: 'donante-1', rol: { nombre: RolEnum.DONANTE } } },
    );
    expect(res.periodo).toBe('2026-12');
    expect(mockTrazabilidadService.consultar).toHaveBeenCalledWith(
      '2026-12',
      'donante-1',
      RolEnum.DONANTE,
    );
  });
});
