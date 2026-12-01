import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  NotificacionCaducidadModel,
  type TipoNotificacionCaducidadEnum,
} from '../../../../domain/models/notificacion-caducidad.model.js';
import type {
  FiltrosConsultaNotificaciones,
  NotificacionCaducidadRepositoryPort,
  ResultadoPaginadoNotificaciones,
} from '../../../../domain/ports/notificacion-caducidad-repository.port.js';
import { NotificacionCaducidadEntity } from './notificacion-caducidad.entity.js';

@Injectable()
export class NotificacionCaducidadTypeOrmAdapter
  implements NotificacionCaducidadRepositoryPort
{
  constructor(
    @InjectRepository(NotificacionCaducidadEntity)
    private readonly repo: Repository<NotificacionCaducidadEntity>,
  ) {}

  async save(notificacion: NotificacionCaducidadModel): Promise<NotificacionCaducidadModel> {
    const entity = this.repo.create({
      id: notificacion.id,
      loteId: notificacion.loteId,
      codigoLote: notificacion.codigoLote,
      nombreInsumo: notificacion.nombreInsumo,
      tipo: notificacion.tipo,
      mensaje: notificacion.mensaje,
      fechaVencimiento: notificacion.fechaVencimiento,
      diasRestantes: notificacion.diasRestantes,
      rolDestino: notificacion.rolDestino,
      leida: notificacion.leida,
      leidaPorId: notificacion.leidaPorId ?? null,
      leidaEn: notificacion.leidaEn ?? null,
    });

    const guardada = await this.repo.save(entity);
    return this.toDomain(guardada);
  }

  async findById(id: string): Promise<NotificacionCaducidadModel | null> {
    const entity = await this.repo.findOne({ where: { id } });
    return entity ? this.toDomain(entity) : null;
  }

  async existePorLoteYTipo(
    loteId: string,
    tipo: TipoNotificacionCaducidadEnum,
  ): Promise<boolean> {
    const count = await this.repo.count({
      where: { loteId, tipo },
    });
    return count > 0;
  }

  async search(
    filtros: FiltrosConsultaNotificaciones,
  ): Promise<ResultadoPaginadoNotificaciones<NotificacionCaducidadModel>> {
    const page = Number(filtros.page) || 1;
    const limit = Number(filtros.limit) || 10;
    const skip = (page - 1) * limit;

    const qb = this.repo.createQueryBuilder('notif');

    if (filtros.tipo) {
      qb.andWhere('notif.tipo = :tipo', { tipo: filtros.tipo });
    }

    if (filtros.leida !== undefined) {
      qb.andWhere('notif.leida = :leida', { leida: filtros.leida });
    }

    qb.orderBy('notif.leida', 'ASC');
    qb.addOrderBy('notif.fechaVencimiento', 'ASC');
    qb.addOrderBy('notif.createdAt', 'DESC');

    qb.skip(skip).take(limit);

    const [entities, total] = await qb.getManyAndCount();

    return {
      data: entities.map((e) => this.toDomain(e)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  private toDomain(e: NotificacionCaducidadEntity): NotificacionCaducidadModel {
    return new NotificacionCaducidadModel(
      e.id,
      e.loteId,
      e.codigoLote,
      e.nombreInsumo,
      e.tipo,
      e.mensaje,
      new Date(e.fechaVencimiento),
      e.diasRestantes,
      e.rolDestino,
      e.leida,
      e.leidaPorId,
      e.leidaEn ? new Date(e.leidaEn) : null,
      e.createdAt,
      e.updatedAt,
    );
  }
}
