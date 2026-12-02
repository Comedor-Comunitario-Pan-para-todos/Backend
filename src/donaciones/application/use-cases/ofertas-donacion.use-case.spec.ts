import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  EstadoLoteEnum,
  LoteInventarioModel,
  UnidadMedidaInsumoEnum,
} from '../../../inventario/domain/models/lote-inventario.model.js';
import type { InventarioRepositoryPort } from '../../../inventario/domain/ports/inventario-repository.port.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';
import {
  EstadoOfertaDonacionEnum,
  OfertaDonacionModel,
} from '../../domain/models/donacion.model.js';
import type { DonacionRepositoryPort } from '../../domain/ports/donacion-repository.port.js';
import {
  CAPACIDAD_MAXIMA_BODEGA,
  OfertasDonacionUseCase,
} from './ofertas-donacion.use-case.js';

describe('OfertasDonacionUseCase (RF-11)', () => {
  let useCase: OfertasDonacionUseCase;
  let mockDonacionRepo: DonacionRepositoryPort;
  let mockInventarioRepo: InventarioRepositoryPort;
  let ofertaPendiente: OfertaDonacionModel;

  beforeEach(() => {
    ofertaPendiente = new OfertaDonacionModel(
      'oferta-uuid-1',
      'OFD-2026-0001',
      'donante-uuid-1',
      'Supermercados El Jardín',
      'CORPORATIVO',
      '3001112233',
      EstadoOfertaDonacionEnum.PENDIENTE,
      [
        {
          id: 'item-1',
          nombreInsumo: 'Arroz',
          categoria: 'Granos',
          cantidadEstimada: 50,
          unidadMedida: UnidadMedidaInsumoEnum.KG,
        },
      ],
      'Nueva oferta de donación OFD-2026-0001',
    );

    mockDonacionRepo = {
      saveOferta: vi.fn().mockImplementation((o: OfertaDonacionModel) => Promise.resolve(o)),
      findOfertaById: vi.fn().mockImplementation((id: string) =>
        Promise.resolve(id === 'oferta-uuid-1' ? ofertaPendiente : null),
      ),
      generarSiguienteCodigoOferta: vi.fn().mockResolvedValue('OFD-2026-0002'),
      searchOfertas: vi.fn(),
      saveDonacion: vi.fn(),
      findDonacionById: vi.fn(),
      findDonacionByOfertaId: vi.fn(),
      generarSiguienteCodigoDonacion: vi.fn(),
      searchDonaciones: vi.fn(),
      saveRecibo: vi.fn(),
      findReciboByDonacionId: vi.fn(),
      generarSiguienteCodigoRecibo: vi.fn(),
    };

    mockInventarioRepo = {
      save: vi.fn(),
      findById: vi.fn(),
      findByCodigoLote: vi.fn(),
      generarSiguienteCodigoLote: vi.fn(),
      search: vi.fn().mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 500,
        totalPages: 1,
      }),
      findDisponiblesPorInsumoOrdenadoPorVencimiento: vi.fn(),
      findLotesActivosParaEvaluacionCaducidad: vi.fn(),
      registrarMovimientoConsumo: vi.fn(),
    };

    useCase = new OfertasDonacionUseCase(mockDonacionRepo, mockInventarioRepo);
  });

  it('debe crear una oferta en estado PENDIENTE y generar notificación automática para Coordinadora', async () => {
    const res = await useCase.crearOferta(
      {
        nombreDonante: 'Panadería Central',
        tipoDonante: 'COMUNITARIO',
        items: [
          {
            nombreInsumo: 'Pan integral',
            categoria: 'Panadería',
            cantidadEstimada: 20,
            unidadMedida: UnidadMedidaInsumoEnum.UNIDAD,
          },
        ],
      },
      'donante-uuid-1',
    );

    expect(res.estado).toBe(EstadoOfertaDonacionEnum.PENDIENTE);
    expect(res.codigoOferta).toBe('OFD-2026-0002');
    expect(res.notificacionCoordinadora).toContain('OFD-2026-0002');
    expect(mockDonacionRepo.saveOferta).toHaveBeenCalledTimes(1);
  });

  it('debe aceptar una oferta verificando capacidad y generando confirmación automática al donante', async () => {
    const res = await useCase.aceptarOferta(
      'oferta-uuid-1',
      { observacionCapacidad: 'Estantería A disponible' },
      'coord-uuid-1',
    );

    expect(res.estado).toBe(EstadoOfertaDonacionEnum.ACEPTADA);
    expect(res.capacidadVerificada).toBe(true);
    expect(res.revisadaPorId).toBe('coord-uuid-1');
    expect(res.confirmacionDonante).toContain('ACEPTADA');
    expect(mockDonacionRepo.saveOferta).toHaveBeenCalledTimes(1);
  });

  it('debe rechazar con ConflictException si se excede la capacidad máxima de bodega', async () => {
    vi.mocked(mockInventarioRepo.search).mockResolvedValue({
      data: [
        new LoteInventarioModel(
          'lote-lleno',
          'LOT-01',
          'Arroz',
          'Granos',
          CAPACIDAD_MAXIMA_BODEGA,
          CAPACIDAD_MAXIMA_BODEGA,
          UnidadMedidaInsumoEnum.KG,
          new Date(),
          new Date(Date.now() + 86400000),
          EstadoLoteEnum.DISPONIBLE,
        ),
      ],
      total: 1,
      page: 1,
      limit: 500,
      totalPages: 1,
    });

    await expect(useCase.aceptarOferta('oferta-uuid-1', undefined, 'coord-uuid-1')).rejects.toThrow(
      ConflictException,
    );
    expect(mockDonacionRepo.saveOferta).not.toHaveBeenCalled();
  });

  it('debe rechazar una oferta guardando el motivo y sin crear registro de donación', async () => {
    const res = await useCase.rechazarOferta(
      'oferta-uuid-1',
      { motivo: 'No hay espacio refrigerado suficiente esta semana' },
      'coord-uuid-1',
    );

    expect(res.estado).toBe(EstadoOfertaDonacionEnum.RECHAZADA);
    expect(res.motivoRechazo).toContain('No hay espacio refrigerado');
    expect(res.confirmacionDonante).toContain('RECHAZADA');
    expect(mockDonacionRepo.saveDonacion).not.toHaveBeenCalled();
  });

  it('debe impedir aceptar una oferta que ya no esté PENDIENTE', async () => {
    ofertaPendiente.estado = EstadoOfertaDonacionEnum.RECHAZADA;
    await expect(useCase.aceptarOferta('oferta-uuid-1', undefined, 'coord-uuid-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('debe lanzar ForbiddenException si un DONANTE consulta una oferta que no le pertenece', async () => {
    await expect(
      useCase.consultarOfertaPorId('oferta-uuid-1', 'otro-donante', RolEnum.DONANTE),
    ).rejects.toThrow(ForbiddenException);
  });

  it('debe lanzar NotFoundException si la oferta no existe', async () => {
    await expect(
      useCase.consultarOfertaPorId('inexistente', 'coord-uuid-1', RolEnum.COORDINADORA),
    ).rejects.toThrow(NotFoundException);
  });
});
