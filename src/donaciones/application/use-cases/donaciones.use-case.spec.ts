import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnidadMedidaInsumoEnum } from '../../../inventario/domain/models/lote-inventario.model.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';
import {
  DonacionModel,
  EstadoOfertaDonacionEnum,
  OfertaDonacionModel,
  TipoPesoDonacionEnum,
} from '../../domain/models/donacion.model.js';
import type { DonacionRepositoryPort } from '../../domain/ports/donacion-repository.port.js';
import { DonacionesUseCase } from './donaciones.use-case.js';

describe('DonacionesUseCase (RF-11)', () => {
  let useCase: DonacionesUseCase;
  let mockRepo: DonacionRepositoryPort;
  let ofertaAceptada: OfertaDonacionModel;

  beforeEach(() => {
    ofertaAceptada = new OfertaDonacionModel(
      'oferta-aceptada-1',
      'OFD-2026-0001',
      'donante-uuid-1',
      'Supermercados El Jardín',
      'CORPORATIVO',
      null,
      EstadoOfertaDonacionEnum.ACEPTADA,
      [],
      'Notif',
    );

    mockRepo = {
      saveOferta: vi.fn(),
      findOfertaById: vi.fn().mockImplementation((id: string) =>
        Promise.resolve(id === 'oferta-aceptada-1' ? ofertaAceptada : null),
      ),
      generarSiguienteCodigoOferta: vi.fn(),
      searchOfertas: vi.fn(),
      saveDonacion: vi.fn().mockImplementation((d: DonacionModel) => Promise.resolve(d)),
      findDonacionById: vi.fn(),
      findDonacionByOfertaId: vi.fn().mockResolvedValue(null),
      generarSiguienteCodigoDonacion: vi.fn().mockResolvedValue('DON-2026-0001'),
      searchDonaciones: vi.fn(),
      saveRecibo: vi.fn(),
      findReciboByDonacionId: vi.fn(),
      generarSiguienteCodigoRecibo: vi.fn(),
    };

    useCase = new DonacionesUseCase(mockRepo);
  });

  it('debe registrar una donación vinculada a una oferta ACEPTADA con peso ESTIMADO o MEDIDO', async () => {
    const res = await useCase.registrarDonacion(
      {
        ofertaId: 'oferta-aceptada-1',
        nombreDonante: 'Supermercados El Jardín',
        pesoTotalKg: 42.5,
        tipoPeso: TipoPesoDonacionEnum.ESTIMADO,
        items: [
          {
            nombreInsumo: 'Arroz blanco',
            categoria: 'Granos',
            cantidadRecibida: 42.5,
            unidadMedida: UnidadMedidaInsumoEnum.KG,
            pesoKg: 42.5,
            tipoPeso: TipoPesoDonacionEnum.ESTIMADO,
          },
        ],
      },
      'coord-uuid-1',
    );

    expect(res.codigoDonacion).toBe('DON-2026-0001');
    expect(res.tipoPeso).toBe(TipoPesoDonacionEnum.ESTIMADO);
    expect(res.pesoTotalKg).toBe(42.5);
    expect(res.donanteId).toBe('donante-uuid-1');
    expect(res.registradaPorId).toBe('coord-uuid-1');
    expect(mockRepo.saveDonacion).toHaveBeenCalledTimes(1);
  });

  it('debe rechazar con BadRequestException si la oferta asociada fue RECHAZADA o sigue PENDIENTE', async () => {
    ofertaAceptada.estado = EstadoOfertaDonacionEnum.RECHAZADA;

    await expect(
      useCase.registrarDonacion(
        {
          ofertaId: 'oferta-aceptada-1',
          nombreDonante: 'Supermercados El Jardín',
          pesoTotalKg: 10,
          tipoPeso: TipoPesoDonacionEnum.MEDIDO,
          items: [
            {
              nombreInsumo: 'Arroz',
              categoria: 'Granos',
              cantidadRecibida: 10,
              unidadMedida: UnidadMedidaInsumoEnum.KG,
              pesoKg: 10,
              tipoPeso: TipoPesoDonacionEnum.MEDIDO,
            },
          ],
        },
        'coord-uuid-1',
      ),
    ).rejects.toThrow(BadRequestException);
    expect(mockRepo.saveDonacion).not.toHaveBeenCalled();
  });

  it('debe rechazar con ConflictException si ya existe una donación registrada para la oferta', async () => {
    vi.mocked(mockRepo.findDonacionByOfertaId).mockResolvedValue(
      new DonacionModel(
        'don-existente',
        'DON-2026-0001',
        'oferta-aceptada-1',
        'donante-uuid-1',
        'Supermercados El Jardín',
        'CORPORATIVO',
        10,
        TipoPesoDonacionEnum.MEDIDO,
        [],
        'coord-uuid-1',
        new Date(),
      ),
    );

    await expect(
      useCase.registrarDonacion(
        {
          ofertaId: 'oferta-aceptada-1',
          nombreDonante: 'Supermercados El Jardín',
          pesoTotalKg: 10,
          tipoPeso: TipoPesoDonacionEnum.MEDIDO,
          items: [
            {
              nombreInsumo: 'Arroz',
              categoria: 'Granos',
              cantidadRecibida: 10,
              unidadMedida: UnidadMedidaInsumoEnum.KG,
              pesoKg: 10,
              tipoPeso: TipoPesoDonacionEnum.MEDIDO,
            },
          ],
        },
        'coord-uuid-1',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('debe lanzar NotFoundException si la ofertaId no existe', async () => {
    await expect(
      useCase.registrarDonacion(
        {
          ofertaId: 'oferta-inexistente',
          nombreDonante: 'Donante X',
          pesoTotalKg: 5,
          tipoPeso: TipoPesoDonacionEnum.ESTIMADO,
          items: [
            {
              nombreInsumo: 'Frijol',
              categoria: 'Granos',
              cantidadRecibida: 5,
              unidadMedida: UnidadMedidaInsumoEnum.KG,
              pesoKg: 5,
              tipoPeso: TipoPesoDonacionEnum.ESTIMADO,
            },
          ],
        },
        'coord-uuid-1',
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('debe lanzar ForbiddenException si un DONANTE intenta consultar una donación ajena', async () => {
    vi.mocked(mockRepo.findDonacionById).mockResolvedValue(
      new DonacionModel(
        'don-1',
        'DON-2026-0001',
        null,
        'otro-donante',
        'Otro',
        'COMUNITARIO',
        10,
        TipoPesoDonacionEnum.MEDIDO,
        [],
        'coord-1',
        new Date(),
      ),
    );

    await expect(
      useCase.consultarDonacionPorId('don-1', 'donante-uuid-1', RolEnum.DONANTE),
    ).rejects.toThrow(ForbiddenException);
  });
});
