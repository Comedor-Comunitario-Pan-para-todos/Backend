import { Injectable } from '@nestjs/common';
import type { ReciboDonacionModel } from '../../../../domain/models/donacion.model.js';
import type { ReciboPdfGeneratorPort } from '../../../../domain/ports/donacion-repository.port.js';

function limpiarTextoPdf(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[()\\]/g, '\\$&');
}

@Injectable()
export class ReciboPdfGeneratorAdapter implements ReciboPdfGeneratorPort {
  async generarPdfRecibo(recibo: ReciboDonacionModel): Promise<Buffer> {
    const lineasTexto: string[] = [
      'COMEDOR COMUNITARIO PAN PARA TODOS - SIG-CCPT',
      'CERTIFICADO / RECIBO DE DONACION DE ALIMENTOS',
      `Codigo de Recibo: ${recibo.codigoRecibo}`,
      `Donacion Vinculada: ${recibo.codigoDonacion} (${recibo.donacionId})`,
      `Donante: ${recibo.nombreDonante || 'No especificado'} (${recibo.tipoDonante})`,
      `Fecha Recepcion: ${new Date(recibo.fechaRecepcion).toISOString()}`,
      `Fecha Emision: ${new Date(recibo.fechaEmision).toISOString()}`,
      `Peso Total: ${recibo.pesoTotalKg} kg (Tipo: ${recibo.tipoPeso})`,
      `Emitido Por ID: ${recibo.emitidoPorId}`,
      '--- DETALLE DE ITEMS ---',
    ];

    if (!recibo.items || recibo.items.length === 0) {
      lineasTexto.push('Sin detalle de items registrados.');
    } else {
      for (const item of recibo.items) {
        lineasTexto.push(
          `- ${item.nombreInsumo} [${item.categoria}]: ${item.cantidadRecibida} ${item.unidadMedida} (${item.pesoKg} kg - ${item.tipoPeso})`,
        );
      }
    }

    if (recibo.observaciones) {
      lineasTexto.push(`Observaciones: ${recibo.observaciones}`);
    }

    if (recibo.advertencias.length > 0) {
      lineasTexto.push('--- ADVERTENCIAS DE DATOS INCOMPLETOS ---');
      for (const adv of recibo.advertencias) {
        lineasTexto.push(`* ${adv}`);
      }
    } else {
      lineasTexto.push('Estado de Verificacion: Donacion con datos completos.');
    }

    let streamContenido = 'BT /F1 10 Tf 45 750 Td 14 TL ';
    for (const linea of lineasTexto) {
      streamContenido += `(${limpiarTextoPdf(linea)}) ' `;
    }
    streamContenido += 'ET';

    const objetos = [
      '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
      '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
      '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
      `4 0 obj\n<< /Length ${Buffer.byteLength(streamContenido, 'utf-8')} >>\nstream\n${streamContenido}\nendstream\nendobj\n`,
      '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    ];

    const header = '%PDF-1.4\n';
    const offsets: number[] = [];
    let body = '';
    let offsetActual = Buffer.byteLength(header, 'utf-8');

    for (const obj of objetos) {
      offsets.push(offsetActual);
      body += obj;
      offsetActual += Buffer.byteLength(obj, 'utf-8');
    }

    const startXref = offsetActual;
    let xref = `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
    for (const offset of offsets) {
      xref += `${String(offset).padStart(10, '0')} 00000 n \n`;
    }

    const trailer = `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF`;

    return Buffer.from(header + body + xref + trailer, 'utf-8');
  }
}
