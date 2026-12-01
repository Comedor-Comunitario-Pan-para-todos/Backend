import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EstadoLoteEnum } from '../../../inventario/domain/models/lote-inventario.model.js';
import {
  INVENTARIO_REPOSITORY_PORT,
  type InventarioRepositoryPort,
} from '../../../inventario/domain/ports/inventario-repository.port.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';
import {
  EstadoOfertaDonacionEnum,
  OfertaDonacionModel,
} from '../../domain/models/donacion.model.js';
import {
  DONACION_REPOSITORY_PORT,
  type DonacionRepositoryPort,
  type FiltrosConsultaOfertas,
  type ResultadoPaginadoDonaciones,
} from '../../domain/ports/donacion-repository.port.js';
import type {
  AceptarOfertaDonacionDto,
  CrearOfertaDonacionDto,
  RechazarOfertaDonacionDto,
} from '../../dto/crear-donacion.dto.js';

export const CAPACIDAD_MAXIMA_BODEGA = 10_000;

@Injectable()
export class OfertasDonacionUseCase {
  constructor(
    @Inject(DONACION_REPOSITORY_PORT)
    private readonly donacionRepository: DonacionRepositoryPort,
    @Inject(INVENTARIO_REPOSITORY_PORT)
    private readonly inventarioRepository: InventarioRepositoryPort,
  ) {}

  async crearOferta(
    dto: CrearOfertaDonacionDto,
    usuarioId: string,
  ): Promise<OfertaDonacionModel> {
    const codigoOferta = await this.donacionRepository.generarSiguienteCodigoOferta();
    const resumenItems = dto.items
      .map((i) => `${i.nombreInsumo} (${i.cantidadEstimada} ${i.unidadMedida})`)
      .join(', ');

    const oferta = new OfertaDonacionModel(
      randomUUID(),
      codigoOferta,
      usuarioId,
      dto.nombreDonante.trim(),
      dto.tipoDonante?.trim() || 'COMUNITARIO',
      dto.contactoDonante?.trim() ?? null,
      EstadoOfertaDonacionEnum.PENDIENTE,
      dto.items.map((item) => ({
        id: randomUUID(),
        nombreInsumo: item.nombreInsumo.trim(),
        categoria: item.categoria.trim(),
        cantidadEstimada: item.cantidadEstimada,
        unidadMedida: item.unidadMedida,
      })),
      `Nueva oferta de donación ${codigoOferta} de ${dto.nombreDonante.trim()}: ${resumenItems}. Pendiente de revisión por Coordinadora.`,
      null,
      null,
      false,
      null,
      null,
      dto.observaciones?.trim() ?? null,
      new Date(),
      new Date(),
    );

    return this.donacionRepository.saveOferta(oferta);
  }

  async aceptarOferta(
    id: string,
    dto: AceptarOfertaDonacionDto | undefined,
    coordinadoraId: string,
  ): Promise<OfertaDonacionModel> {
    const oferta = await this.obtenerOfertaOError(id);

    await this.verificarCapacidadInventario(oferta);

    try {
      oferta.aceptar(coordinadoraId, dto?.observacionCapacidad?.trim());
    } catch (error: unknown) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'No se pudo aceptar la oferta',
      );
    }

    return this.donacionRepository.saveOferta(oferta);
  }

  async rechazarOferta(
    id: string,
    dto: RechazarOfertaDonacionDto,
    coordinadoraId: string,
  ): Promise<OfertaDonacionModel> {
    const oferta = await this.obtenerOfertaOError(id);

    try {
      oferta.rechazar(coordinadoraId, dto.motivo);
    } catch (error: unknown) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'No se pudo rechazar la oferta',
      );
    }

    return this.donacionRepository.saveOferta(oferta);
  }

  async consultarOfertas(
    filtros: FiltrosConsultaOfertas,
  ): Promise<ResultadoPaginadoDonaciones<OfertaDonacionModel>> {
    return this.donacionRepository.searchOfertas(filtros);
  }

  async consultarOfertaPorId(
    id: string,
    usuarioId: string,
    rol: string,
  ): Promise<OfertaDonacionModel> {
    const oferta = await this.obtenerOfertaOError(id);
    if (rol === RolEnum.DONANTE && oferta.donanteId !== usuarioId) {
      throw new ForbiddenException('No tiene permiso para consultar ofertas de otro donante');
    }
    return oferta;
  }

  private async obtenerOfertaOError(id: string): Promise<OfertaDonacionModel> {
    const oferta = await this.donacionRepository.findOfertaById(id);
    if (!oferta) {
      throw new NotFoundException(`No se encontró la oferta de donación con ID "${id}"`);
    }
    return oferta;
  }

  private async verificarCapacidadInventario(oferta: OfertaDonacionModel): Promise<void> {
    const inventario = await this.inventarioRepository.search({
      estado: EstadoLoteEnum.DISPONIBLE,
      page: 1,
      limit: 500,
    });

    const stockActual = inventario.data.reduce(
      (acum, lote) => acum + Number(lote.cantidadActual),
      0,
    );
    const cantidadOferta = oferta.items.reduce(
      (acum, item) => acum + Number(item.cantidadEstimada),
      0,
    );

    if (stockActual + cantidadOferta > CAPACIDAD_MAXIMA_BODEGA) {
      throw new ConflictException(
        `Capacidad de inventario excedida. Disponible en bodega: ${CAPACIDAD_MAXIMA_BODEGA - stockActual}, ofertado: ${cantidadOferta}`,
      );
    }
  }
}
