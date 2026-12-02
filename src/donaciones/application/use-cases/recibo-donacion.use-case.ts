import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';
import {
  type DonacionModel,
  evaluarAdvertenciasRecibo,
  ReciboDonacionModel,
} from '../../domain/models/donacion.model.js';
import {
  DONACION_REPOSITORY_PORT,
  type DonacionRepositoryPort,
  RECIBO_PDF_GENERATOR_PORT,
  type ReciboPdfGeneratorPort,
} from '../../domain/ports/donacion-repository.port.js';
import type { GenerarReciboDonacionDto } from '../../dto/crear-donacion.dto.js';

export interface PdfReciboResultado {
  buffer: Buffer;
  codigoRecibo: string;
  advertencias: string[];
}

@Injectable()
export class ReciboDonacionUseCase {
  constructor(
    @Inject(DONACION_REPOSITORY_PORT)
    private readonly donacionRepository: DonacionRepositoryPort,
    @Inject(RECIBO_PDF_GENERATOR_PORT)
    private readonly pdfGenerator: ReciboPdfGeneratorPort,
  ) {}

  async emitirRecibo(
    donacionId: string,
    usuarioId: string,
    dto?: GenerarReciboDonacionDto,
  ): Promise<ReciboDonacionModel> {
    const donacion = await this.obtenerDonacionOError(donacionId);

    const existente = await this.donacionRepository.findReciboByDonacionId(donacionId);
    if (existente) {
      throw new ConflictException(
        `La donación ${donacion.codigoDonacion} ya tiene emitido el recibo ${existente.codigoRecibo}`,
      );
    }

    const codigoRecibo = await this.donacionRepository.generarSiguienteCodigoRecibo();
    const recibo = this.construirReciboDesdeDonacion(
      donacion,
      codigoRecibo,
      usuarioId,
      dto?.observaciones?.trim() ?? donacion.observaciones ?? null,
    );

    return this.donacionRepository.saveRecibo(recibo);
  }

  async descargarReciboPdf(
    donacionId: string,
    usuarioId: string,
    rol: string,
  ): Promise<PdfReciboResultado> {
    const donacion = await this.obtenerDonacionOError(donacionId);

    if (rol === RolEnum.DONANTE && donacion.donanteId !== usuarioId) {
      throw new ForbiddenException(
        'No tiene permiso para descargar el recibo de una donación de otro donante',
      );
    }

    let recibo = await this.donacionRepository.findReciboByDonacionId(donacionId);
    if (!recibo) {
      const codigoRecibo = `REC-BORRADOR-${donacion.codigoDonacion}`;
      recibo = this.construirReciboDesdeDonacion(
        donacion,
        codigoRecibo,
        usuarioId,
        donacion.observaciones ?? null,
      );
    }

    const buffer = await this.pdfGenerator.generarPdfRecibo(recibo);
    return {
      buffer,
      codigoRecibo: recibo.codigoRecibo,
      advertencias: recibo.advertencias,
    };
  }

  private async obtenerDonacionOError(donacionId: string): Promise<DonacionModel> {
    const donacion = await this.donacionRepository.findDonacionById(donacionId);
    if (!donacion) {
      throw new NotFoundException(`No se encontró la donación con ID "${donacionId}"`);
    }
    return donacion;
  }

  private construirReciboDesdeDonacion(
    donacion: DonacionModel,
    codigoRecibo: string,
    emitidoPorId: string,
    observaciones: string | null,
  ): ReciboDonacionModel {
    const advertencias = evaluarAdvertenciasRecibo(donacion);
    const itemsSnapshot = (donacion.items ?? []).map((item) => ({
      nombreInsumo: item.nombreInsumo,
      categoria: item.categoria,
      cantidadRecibida: item.cantidadRecibida,
      unidadMedida: item.unidadMedida,
      pesoKg: item.pesoKg,
      tipoPeso: item.tipoPeso,
    }));

    return new ReciboDonacionModel(
      randomUUID(),
      codigoRecibo,
      donacion.id,
      donacion.codigoDonacion,
      donacion.donanteId,
      donacion.nombreDonante,
      donacion.tipoDonante,
      donacion.pesoTotalKg,
      donacion.tipoPeso,
      donacion.fechaRecepcion,
      itemsSnapshot,
      advertencias,
      advertencias.length > 0,
      emitidoPorId,
      new Date(),
      observaciones,
      new Date(),
      new Date(),
    );
  }
}
