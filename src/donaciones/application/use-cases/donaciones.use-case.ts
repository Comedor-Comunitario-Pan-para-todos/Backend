import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';
import {
  DonacionModel,
  EstadoOfertaDonacionEnum,
  ItemDonacionModel,
} from '../../domain/models/donacion.model.js';
import {
  DONACION_REPOSITORY_PORT,
  type DonacionRepositoryPort,
  type FiltrosConsultaDonaciones,
  type ResultadoPaginadoDonaciones,
} from '../../domain/ports/donacion-repository.port.js';
import type { CrearDonacionDto } from '../../dto/crear-donacion.dto.js';

@Injectable()
export class DonacionesUseCase {
  constructor(
    @Inject(DONACION_REPOSITORY_PORT)
    private readonly donacionRepository: DonacionRepositoryPort,
  ) {}

  async registrarDonacion(
    dto: CrearDonacionDto,
    coordinadoraId: string,
  ): Promise<DonacionModel> {
    let donanteIdResuelto = dto.donanteId ?? null;

    if (dto.ofertaId) {
      const oferta = await this.donacionRepository.findOfertaById(dto.ofertaId);
      if (!oferta) {
        throw new NotFoundException(`No se encontró la oferta vinculada con ID "${dto.ofertaId}"`);
      }
      if (oferta.estado !== EstadoOfertaDonacionEnum.ACEPTADA) {
        throw new BadRequestException(
          `No se puede registrar una donación desde una oferta en estado ${oferta.estado}. Debe estar ACEPTADA.`,
        );
      }
      const donacionExistente = await this.donacionRepository.findDonacionByOfertaId(dto.ofertaId);
      if (donacionExistente) {
        throw new ConflictException(
          `La oferta ${oferta.codigoOferta} ya tiene registrada la donación ${donacionExistente.codigoDonacion}`,
        );
      }
      if (!donanteIdResuelto) {
        donanteIdResuelto = oferta.donanteId;
      }
    }

    const donacionId = randomUUID();
    const codigoDonacion = await this.donacionRepository.generarSiguienteCodigoDonacion(
      dto.fechaRecepcion,
    );

    const items = dto.items.map(
      (item) =>
        new ItemDonacionModel(
          randomUUID(),
          donacionId,
          item.nombreInsumo.trim(),
          item.categoria.trim(),
          item.cantidadRecibida,
          item.unidadMedida,
          item.pesoKg,
          item.tipoPeso,
        ),
    );

    const donacion = new DonacionModel(
      donacionId,
      codigoDonacion,
      dto.ofertaId ?? null,
      donanteIdResuelto,
      dto.nombreDonante.trim(),
      dto.tipoDonante?.trim() || 'COMUNITARIO',
      dto.pesoTotalKg,
      dto.tipoPeso,
      items,
      coordinadoraId,
      dto.fechaRecepcion ? new Date(dto.fechaRecepcion) : new Date(),
      dto.observaciones?.trim() ?? null,
      new Date(),
      new Date(),
    );

    return this.donacionRepository.saveDonacion(donacion);
  }

  async consultarDonaciones(
    filtros: FiltrosConsultaDonaciones,
  ): Promise<ResultadoPaginadoDonaciones<DonacionModel>> {
    return this.donacionRepository.searchDonaciones(filtros);
  }

  async consultarDonacionPorId(
    id: string,
    usuarioId: string,
    rol: string,
  ): Promise<DonacionModel> {
    const donacion = await this.donacionRepository.findDonacionById(id);
    if (!donacion) {
      throw new NotFoundException(`No se encontró la donación con ID "${id}"`);
    }
    if (rol === RolEnum.DONANTE && donacion.donanteId !== usuarioId) {
      throw new ForbiddenException('No tiene permiso para consultar donaciones de otro donante');
    }
    return donacion;
  }
}
