import { describe, expect, it } from 'vitest';
import { UnidadMedidaInsumoEnum } from '../../../../../inventario/domain/models/lote-inventario.model.js';
import {
  ReciboDonacionModel,
  TipoPesoDonacionEnum,
} from '../../../../domain/models/donacion.model.js';
import { ReciboPdfGeneratorAdapter } from './recibo-pdf-generator.adapter.js';

describe('ReciboPdfGeneratorAdapter (RF-12)', () => {
  it('debe generar un PDF válido con donante, ítems, peso y advertencias cuando existen', async () => {
    const adapter = new ReciboPdfGeneratorAdapter();
    const recibo = new ReciboDonacionModel(
      'rec-1',
      'REC-2026-0001',
      'don-1',
      'DON-2026-0001',
      null,
      'Panadería El Jardín',
      'COMUNITARIO',
      18.5,
      TipoPesoDonacionEnum.ESTIMADO,
      new Date('2026-12-02T10:00:00.000Z'),
      [
        {
          nombreInsumo: 'Pan integral',
          categoria: 'Panadería',
          cantidadRecibida: 18.5,
          unidadMedida: UnidadMedidaInsumoEnum.KG,
          pesoKg: 18.5,
          tipoPeso: TipoPesoDonacionEnum.ESTIMADO,
        },
      ],
      ['El peso total fue marcado como ESTIMADO (sin medición verificada en báscula).'],
      true,
      'coord-1',
      new Date('2026-12-02T10:05:00.000Z'),
    );

    const buffer = await adapter.generarPdfRecibo(recibo);
    const contenido = buffer.toString('utf-8');

    expect(contenido.startsWith('%PDF-1.4')).toBe(true);
    expect(contenido).toContain('REC-2026-0001');
    expect(contenido).toContain('Panaderia El Jardin');
    expect(contenido).toContain('18.5 kg');
    expect(contenido).toContain('ADVERTENCIAS DE DATOS INCOMPLETOS');
    expect(contenido).toContain('xref');
    expect(contenido.endsWith('%%EOF')).toBe(true);
  });
});
