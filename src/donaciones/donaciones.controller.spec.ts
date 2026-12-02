import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolEnum } from '../usuarios/enums/rol.enum.js';
import type { DonacionesUseCase } from './application/use-cases/donaciones.use-case.js';
import type { OfertasDonacionUseCase } from './application/use-cases/ofertas-donacion.use-case.js';
import type { ReciboDonacionUseCase } from './application/use-cases/recibo-donacion.use-case.js';
import { DonacionesController } from './donaciones.controller.js';
import { OfertasDonacionController } from './ofertas-donacion.controller.js';
import { TipoPesoDonacionEnum } from './domain/models/donacion.model.js';
import { UnidadMedidaInsumoEnum } from '../inventario/domain/models/lote-inventario.model.js';

describe('Controladores de Donaciones y Ofertas (RF-11 y RF-12)', () => {
  let ofertasController: OfertasDonacionController;
  let donacionesController: DonacionesController;
  let mockOfertasUseCase: OfertasDonacionUseCase;
  let mockDonacionesUseCase: DonacionesUseCase;
  let mockReciboUseCase: ReciboDonacionUseCase;

  beforeEach(() => {
    mockOfertasUseCase = {
      crearOferta: vi.fn().mockResolvedValue({ id: 'of-1' }),
      aceptarOferta: vi.fn().mockResolvedValue({ id: 'of-1', estado: 'ACEPTADA' }),
      rechazarOferta: vi.fn().mockResolvedValue({ id: 'of-1', estado: 'RECHAZADA' }),
      consultarOfertas: vi.fn().mockResolvedValue({ data: [], total: 0, page: 1, limit: 10, totalPages: 1 }),
      consultarOfertaPorId: vi.fn().mockResolvedValue({ id: 'of-1' }),
    } as unknown as OfertasDonacionUseCase;

    mockDonacionesUseCase = {
      registrarDonacion: vi.fn().mockResolvedValue({ id: 'don-1', tipoPeso: TipoPesoDonacionEnum.MEDIDO }),
      consultarDonaciones: vi.fn().mockResolvedValue({ data: [], total: 0, page: 1, limit: 10, totalPages: 1 }),
      consultarDonacionPorId: vi.fn().mockResolvedValue({ id: 'don-1' }),
    } as unknown as DonacionesUseCase;

    mockReciboUseCase = {
      emitirRecibo: vi.fn().mockResolvedValue({
        id: 'rec-1',
        codigoRecibo: 'REC-2026-0001',
        advertencias: [],
        tieneDatosIncompletos: false,
      }),
      descargarReciboPdf: vi.fn().mockResolvedValue({
        buffer: Buffer.from('%PDF-1.4\n%%EOF'),
        codigoRecibo: 'REC-2026-0001',
        advertencias: ['Peso estimado'],
      }),
    } as unknown as ReciboDonacionUseCase;

    ofertasController = new OfertasDonacionController(mockOfertasUseCase);
    donacionesController = new DonacionesController(mockDonacionesUseCase, mockReciboUseCase);
  });

  it('debe filtrar ofertas por donanteId cuando quien consulta tiene rol DONANTE', async () => {
    await ofertasController.consultarOfertas(
      { page: 1, limit: 10 },
      { user: { id: 'donante-1', rol: { nombre: RolEnum.DONANTE } } },
    );

    expect(mockOfertasUseCase.consultarOfertas).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      donanteId: 'donante-1',
    });
  });

  it('debe permitir a COORDINADORA consultar todas las ofertas sin restringir donanteId', async () => {
    await ofertasController.consultarOfertas(
      { page: 1, limit: 10 },
      { user: { id: 'coord-1', rol: { nombre: RolEnum.COORDINADORA } } },
    );

    expect(mockOfertasUseCase.consultarOfertas).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      donanteId: undefined,
    });
  });

  it('debe delegar el registro de donación con peso MEDIDO o ESTIMADO al caso de uso', async () => {
    const res = await donacionesController.registrarDonacion(
      {
        nombreDonante: 'Éxito',
        pesoTotalKg: 25,
        tipoPeso: TipoPesoDonacionEnum.MEDIDO,
        items: [
          {
            nombreInsumo: 'Lentejas',
            categoria: 'Granos',
            cantidadRecibida: 25,
            unidadMedida: UnidadMedidaInsumoEnum.KG,
            pesoKg: 25,
            tipoPeso: TipoPesoDonacionEnum.MEDIDO,
          },
        ],
      },
      { user: { id: 'coord-1' } },
    );

    expect(res.tipoPeso).toBe(TipoPesoDonacionEnum.MEDIDO);
    expect(mockDonacionesUseCase.registrarDonacion).toHaveBeenCalledTimes(1);
  });

  it('debe emitir un recibo oficial vinculado a la donación', async () => {
    const res = await donacionesController.emitirRecibo(
      'don-1',
      { observaciones: 'Todo ok' },
      { user: { id: 'coord-1' } },
    );

    expect(res.codigoRecibo).toBe('REC-2026-0001');
    expect(mockReciboUseCase.emitirRecibo).toHaveBeenCalledWith('don-1', 'coord-1', {
      observaciones: 'Todo ok',
    });
  });

  it('debe descargar el PDF del recibo con cabeceras de contenido y advertencias', async () => {
    const resMock = {
      setHeader: vi.fn(),
      end: vi.fn(),
    } as any;

    await donacionesController.descargarReciboPdf(
      'don-1',
      { user: { id: 'coord-1', rol: { nombre: RolEnum.COORDINADORA } } },
      resMock,
    );

    expect(resMock.setHeader).toHaveBeenCalledWith('Content-Type', 'application/pdf');
    expect(resMock.setHeader).toHaveBeenCalledWith('X-Advertencias-Count', '1');
    expect(resMock.end).toHaveBeenCalled();
  });
});
