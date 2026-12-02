import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EstadoLoteEnum,
  LoteInventarioModel,
  UnidadMedidaInsumoEnum,
} from '../../../inventario/domain/models/lote-inventario.model.js';
import type { InventarioRepositoryPort } from '../../../inventario/domain/ports/inventario-repository.port.js';
import { TipoNotificacionCaducidadEnum } from '../../domain/models/notificacion-caducidad.model.js';
import type { NotificacionCaducidadRepositoryPort } from '../../domain/ports/notificacion-caducidad-repository.port.js';
import { EvaluarCaducidadLotesUseCase } from './evaluar-caducidad-lotes.use-case.js';

describe('EvaluarCaducidadLotesUseCase (RF-09)', () => {
  let useCase: EvaluarCaducidadLotesUseCase;
  let mockInventarioRepo: InventarioRepositoryPort;
  let mockNotificacionRepo: NotificacionCaducidadRepositoryPort;

  const fechaReferencia = new Date('2026-12-01T12:00:00.000Z');

  beforeEach(() => {
    mockInventarioRepo = {
      save: vi.fn().mockImplementation((lote: LoteInventarioModel) => Promise.resolve(lote)),
      findById: vi.fn(),
      findByCodigoLote: vi.fn(),
      generarSiguienteCodigoLote: vi.fn(),
      search: vi.fn(),
      findDisponiblesPorInsumoOrdenadoPorVencimiento: vi.fn(),
      findLotesActivosParaEvaluacionCaducidad: vi.fn().mockResolvedValue([]),
      registrarMovimientoConsumo: vi.fn(),
    };

    mockNotificacionRepo = {
      save: vi.fn().mockImplementation((n) => Promise.resolve(n)),
      findById: vi.fn(),
      existePorLoteYTipo: vi.fn().mockResolvedValue(false),
      search: vi.fn(),
    };

    useCase = new EvaluarCaducidadLotesUseCase(mockInventarioRepo, mockNotificacionRepo);
  });

  it('debe bloquear automáticamente lotes que alcanzan la fecha límite y generar alerta sin descartarlos', async () => {
    const loteVencido = new LoteInventarioModel(
      'lote-vencido-1',
      'LOT-2026-LECH-0001',
      'Leche Entera',
      'Lácteos',
      30,
      30,
      UnidadMedidaInsumoEnum.L,
      new Date('2026-11-20T12:00:00.000Z'),
      new Date('2026-12-01T12:00:00.000Z'),
      EstadoLoteEnum.DISPONIBLE,
    );

    vi.mocked(mockInventarioRepo.findLotesActivosParaEvaluacionCaducidad).mockResolvedValue([
      loteVencido,
    ]);

    const resumen = await useCase.execute(fechaReferencia, 7);

    expect(resumen.lotesEvaluados).toBe(1);
    expect(resumen.lotesBloqueados).toBe(1);
    expect(resumen.alertasBloqueoGeneradas).toBe(1);
    expect(loteVencido.estado).toBe(EstadoLoteEnum.BLOQUEADO);
    // El lote no se descarta automáticamente (mantiene stock hasta decisión humana)
    expect(loteVencido.cantidadActual).toBe(30);
    expect(mockInventarioRepo.save).toHaveBeenCalledWith(loteVencido);
    expect(mockNotificacionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        loteId: 'lote-vencido-1',
        tipo: TipoNotificacionCaducidadEnum.LOTE_BLOQUEADO,
        rolDestino: 'COORDINADORA',
      }),
    );
  });

  it('debe generar notificación preventiva para lotes próximos a vencer dentro del umbral', async () => {
    const loteProximo = new LoteInventarioModel(
      'lote-prox-1',
      'LOT-2026-POLL-0002',
      'Pollo',
      'Cárnicos',
      20,
      20,
      UnidadMedidaInsumoEnum.KG,
      new Date('2026-11-25T12:00:00.000Z'),
      new Date('2026-12-04T12:00:00.000Z'),
      EstadoLoteEnum.DISPONIBLE,
    );

    vi.mocked(mockInventarioRepo.findLotesActivosParaEvaluacionCaducidad).mockResolvedValue([
      loteProximo,
    ]);

    const resumen = await useCase.execute(fechaReferencia, 7);

    expect(resumen.lotesBloqueados).toBe(0);
    expect(resumen.alertasPreventivasGeneradas).toBe(1);
    expect(loteProximo.estado).toBe(EstadoLoteEnum.DISPONIBLE);
    expect(mockNotificacionRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        loteId: 'lote-prox-1',
        tipo: TipoNotificacionCaducidadEnum.PROXIMO_A_VENCER,
        diasRestantes: 3,
      }),
    );
  });

  it('no debe duplicar notificaciones si ya existe una alerta del mismo tipo para el lote', async () => {
    const loteProximo = new LoteInventarioModel(
      'lote-prox-dup',
      'LOT-2026-YOGU-0003',
      'Yogurt',
      'Lácteos',
      15,
      15,
      UnidadMedidaInsumoEnum.L,
      new Date('2026-11-25T12:00:00.000Z'),
      new Date('2026-12-03T12:00:00.000Z'),
      EstadoLoteEnum.DISPONIBLE,
    );

    vi.mocked(mockInventarioRepo.findLotesActivosParaEvaluacionCaducidad).mockResolvedValue([
      loteProximo,
    ]);
    vi.mocked(mockNotificacionRepo.existePorLoteYTipo).mockResolvedValue(true);

    const resumen = await useCase.execute(fechaReferencia, 7);

    expect(resumen.alertasPreventivasGeneradas).toBe(0);
    expect(mockNotificacionRepo.save).not.toHaveBeenCalled();
  });

  it('no debe emitir alerta si el vencimiento supera el umbral configurado', async () => {
    const loteLejano = new LoteInventarioModel(
      'lote-lejano-1',
      'LOT-2026-ARRO-0004',
      'Arroz',
      'Granos',
      50,
      50,
      UnidadMedidaInsumoEnum.KG,
      new Date('2026-11-25T12:00:00.000Z'),
      new Date('2027-03-01T12:00:00.000Z'),
      EstadoLoteEnum.DISPONIBLE,
    );

    vi.mocked(mockInventarioRepo.findLotesActivosParaEvaluacionCaducidad).mockResolvedValue([
      loteLejano,
    ]);

    const resumen = await useCase.execute(fechaReferencia, 7);

    expect(resumen.lotesEvaluados).toBe(1);
    expect(resumen.alertasPreventivasGeneradas).toBe(0);
    expect(resumen.lotesBloqueados).toBe(0);
    expect(mockNotificacionRepo.save).not.toHaveBeenCalled();
  });
});
