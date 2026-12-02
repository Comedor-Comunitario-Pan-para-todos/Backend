import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnidadMedidaInsumoEnum } from '../../../inventario/domain/models/lote-inventario.model.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';
import {
  DonacionModel,
  ItemDonacionModel,
  ReciboDonacionModel,
  TipoPesoDonacionEnum,
} from '../../domain/models/donacion.model.js';
import type {
  DonacionRepositoryPort,
  ReciboPdfGeneratorPort,
} from '../../domain/ports/donacion-repository.port.js';
import { ReciboDonacionUseCase } from './recibo-donacion.use-case.js';

describe('ReciboDonacionUseCase (RF-12)', () => {
  let useCase: ReciboDonacionUseCase;
  let mockRepo: DonacionRepositoryPort;
  let mockPdfGenerator: ReciboPdfGeneratorPort;

  let donacionCompleta: DonacionModel;
  let donacionIncompleta: DonacionModel;

  beforeEach(() => {
    donacionCompleta = new DonacionModel(
      'don-completa-1',
      'DON-2026-0001',
      'oferta-1',
      'donante-uuid-1',
      'Supermercados El Jardín',
      'CORPORATIVO',
      50,
      TipoPesoDonacionEnum.MEDIDO,
      [
        new ItemDonacionModel(
          'item-1',
          'don-completa-1',
          'Arroz blanco',
          'Granos',
          50,
          UnidadMedidaInsumoEnum.KG,
          50,
          TipoPesoDonacionEnum.MEDIDO,
        ),
      ],
      'coord-uuid-1',
      new Date('2026-12-01T10:00:00.000Z'),
    );

    donacionIncompleta = new DonacionModel(
      'don-incompleta-2',
      'DON-2026-0002',
      null,
      null,
      'Donante Anónimo',
      'COMUNITARIO',
      15,
      TipoPesoDonacionEnum.ESTIMADO,
      [],
      'coord-uuid-1',
      new Date('2026-12-01T11:00:00.000Z'),
    );

    mockRepo = {
      saveOferta: vi.fn(),
      findOfertaById: vi.fn(),
      generarSiguienteCodigoOferta: vi.fn(),
      searchOfertas: vi.fn(),
      saveDonacion: vi.fn(),
      findDonacionById: vi.fn().mockImplementation((id: string) => {
        if (id === 'don-completa-1') return Promise.resolve(donacionCompleta);
        if (id === 'don-incompleta-2') return Promise.resolve(donacionIncompleta);
        return Promise.resolve(null);
      }),
      findDonacionByOfertaId: vi.fn(),
      generarSiguienteCodigoDonacion: vi.fn(),
      searchDonaciones: vi.fn(),
      saveRecibo: vi.fn().mockImplementation((r: ReciboDonacionModel) => Promise.resolve(r)),
      findReciboByDonacionId: vi.fn().mockResolvedValue(null),
      generarSiguienteCodigoRecibo: vi.fn().mockResolvedValue('REC-2026-0001'),
    };

    mockPdfGenerator = {
      generarPdfRecibo: vi.fn().mockResolvedValue(Buffer.from('%PDF-1.4\n%%EOF')),
    };

    useCase = new ReciboDonacionUseCase(mockRepo, mockPdfGenerator);
  });

  it('debe emitir recibo sin advertencias cuando la donación tiene datos completos y peso MEDIDO', async () => {
    const recibo = await useCase.emitirRecibo('don-completa-1', 'coord-uuid-1');

    expect(recibo.codigoRecibo).toBe('REC-2026-0001');
    expect(recibo.donacionId).toBe('don-completa-1');
    expect(recibo.nombreDonante).toBe('Supermercados El Jardín');
    expect(recibo.pesoTotalKg).toBe(50);
    expect(recibo.items).toHaveLength(1);
    expect(recibo.advertencias).toEqual([]);
    expect(recibo.tieneDatosIncompletos).toBe(false);
    expect(mockRepo.saveRecibo).toHaveBeenCalledTimes(1);
  });

  it('debe emitir recibo con advertencias explícitas (sin bloquear) cuando faltan datos o el peso es ESTIMADO', async () => {
    const recibo = await useCase.emitirRecibo('don-incompleta-2', 'coord-uuid-1');

    expect(recibo.tieneDatosIncompletos).toBe(true);
    expect(recibo.advertencias.length).toBeGreaterThanOrEqual(3);
    expect(recibo.advertencias.join(' ')).toContain('ESTIMADO');
    expect(recibo.advertencias.join(' ')).toContain('usuario donante');
    expect(recibo.advertencias.join(' ')).toContain('ítems');
    expect(mockRepo.saveRecibo).toHaveBeenCalledTimes(1);
  });

  it('debe rechazar con ConflictException si la donación ya tiene un recibo emitido', async () => {
    vi.mocked(mockRepo.findReciboByDonacionId).mockResolvedValue(
      new ReciboDonacionModel(
        'rec-1',
        'REC-2026-0001',
        'don-completa-1',
        'DON-2026-0001',
        'donante-uuid-1',
        'Supermercados El Jardín',
        'CORPORATIVO',
        50,
        TipoPesoDonacionEnum.MEDIDO,
        new Date(),
        [],
        [],
        false,
        'coord-uuid-1',
        new Date(),
      ),
    );

    await expect(useCase.emitirRecibo('don-completa-1', 'coord-uuid-1')).rejects.toThrow(
      ConflictException,
    );
    expect(mockRepo.saveRecibo).not.toHaveBeenCalled();
  });

  it('debe generar el PDF del recibo vinculado a la donación con sus advertencias', async () => {
    const resultado = await useCase.descargarReciboPdf(
      'don-incompleta-2',
      'coord-uuid-1',
      RolEnum.COORDINADORA,
    );

    expect(resultado.buffer.toString('utf-8')).toContain('%PDF-1.4');
    expect(resultado.advertencias.length).toBeGreaterThan(0);
    expect(mockPdfGenerator.generarPdfRecibo).toHaveBeenCalledTimes(1);
  });

  it('debe impedir con ForbiddenException que un DONANTE descargue el recibo de otro donante', async () => {
    await expect(
      useCase.descargarReciboPdf('don-completa-1', 'otro-donante', RolEnum.DONANTE),
    ).rejects.toThrow(ForbiddenException);
    expect(mockPdfGenerator.generarPdfRecibo).not.toHaveBeenCalled();
  });

  it('debe lanzar NotFoundException si la donación no existe', async () => {
    await expect(useCase.emitirRecibo('no-existe', 'coord-uuid-1')).rejects.toThrow(
      NotFoundException,
    );
  });
});
