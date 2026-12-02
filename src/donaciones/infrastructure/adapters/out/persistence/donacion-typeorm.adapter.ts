import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  DonacionModel,
  ItemDonacionModel,
  OfertaDonacionModel,
  ReciboDonacionModel,
} from '../../../../domain/models/donacion.model.js';
import type {
  DonacionRepositoryPort,
  FiltrosConsultaDonaciones,
  FiltrosConsultaOfertas,
  ResultadoPaginadoDonaciones,
} from '../../../../domain/ports/donacion-repository.port.js';
import { DonacionEntity, ItemDonacionEntity } from './donacion.entity.js';
import { OfertaDonacionEntity } from './oferta-donacion.entity.js';
import { ReciboDonacionEntity } from './recibo-donacion.entity.js';

@Injectable()
export class DonacionTypeOrmAdapter implements DonacionRepositoryPort {
  constructor(
    @InjectRepository(OfertaDonacionEntity)
    private readonly ofertaRepo: Repository<OfertaDonacionEntity>,
    @InjectRepository(DonacionEntity)
    private readonly donacionRepo: Repository<DonacionEntity>,
    @InjectRepository(ReciboDonacionEntity)
    private readonly reciboRepo: Repository<ReciboDonacionEntity>,
  ) {}

  async saveOferta(oferta: OfertaDonacionModel): Promise<OfertaDonacionModel> {
    const entity = this.ofertaRepo.create({
      id: oferta.id,
      codigoOferta: oferta.codigoOferta,
      donanteId: oferta.donanteId,
      nombreDonante: oferta.nombreDonante,
      tipoDonante: oferta.tipoDonante,
      contactoDonante: oferta.contactoDonante,
      estado: oferta.estado,
      items: oferta.items,
      notificacionCoordinadora: oferta.notificacionCoordinadora,
      confirmacionDonante: oferta.confirmacionDonante,
      motivoRechazo: oferta.motivoRechazo,
      capacidadVerificada: oferta.capacidadVerificada,
      revisadaPorId: oferta.revisadaPorId,
      revisadaEn: oferta.revisadaEn,
      observaciones: oferta.observaciones ?? null,
    });

    const guardada = await this.ofertaRepo.save(entity);
    return this.ofertaToDomain(guardada);
  }

  async findOfertaById(id: string): Promise<OfertaDonacionModel | null> {
    const entity = await this.ofertaRepo.findOne({ where: { id } });
    return entity ? this.ofertaToDomain(entity) : null;
  }

  async generarSiguienteCodigoOferta(fecha: Date = new Date()): Promise<string> {
    const year = fecha.getFullYear();
    const patron = `OFD-${year}-%`;
    const conteo = await this.ofertaRepo
      .createQueryBuilder('oferta')
      .where('oferta.codigoOferta LIKE :patron', { patron })
      .getCount();
    return `OFD-${year}-${String(conteo + 1).padStart(4, '0')}`;
  }

  async searchOfertas(
    filtros: FiltrosConsultaOfertas,
  ): Promise<ResultadoPaginadoDonaciones<OfertaDonacionModel>> {
    const page = Number(filtros.page) || 1;
    const limit = Number(filtros.limit) || 10;
    const skip = (page - 1) * limit;

    const qb = this.ofertaRepo.createQueryBuilder('oferta');

    if (filtros.estado) {
      qb.andWhere('oferta.estado = :estado', { estado: filtros.estado });
    }
    if (filtros.donanteId) {
      qb.andWhere('oferta.donanteId = :donanteId', { donanteId: filtros.donanteId });
    }

    qb.orderBy('oferta.createdAt', 'DESC');
    qb.skip(skip).take(limit);

    const [entities, total] = await qb.getManyAndCount();
    return {
      data: entities.map((e) => this.ofertaToDomain(e)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async saveDonacion(donacion: DonacionModel): Promise<DonacionModel> {
    const entity = this.donacionRepo.create({
      id: donacion.id,
      codigoDonacion: donacion.codigoDonacion,
      ofertaId: donacion.ofertaId,
      donanteId: donacion.donanteId,
      nombreDonante: donacion.nombreDonante,
      tipoDonante: donacion.tipoDonante,
      pesoTotalKg: donacion.pesoTotalKg,
      tipoPeso: donacion.tipoPeso,
      registradaPorId: donacion.registradaPorId,
      fechaRecepcion: donacion.fechaRecepcion,
      observaciones: donacion.observaciones ?? null,
      items: donacion.items.map((item) => {
        const itemEntity = new ItemDonacionEntity();
        itemEntity.id = item.id;
        itemEntity.donacionId = donacion.id;
        itemEntity.nombreInsumo = item.nombreInsumo;
        itemEntity.categoria = item.categoria;
        itemEntity.cantidadRecibida = item.cantidadRecibida;
        itemEntity.unidadMedida = item.unidadMedida;
        itemEntity.pesoKg = item.pesoKg;
        itemEntity.tipoPeso = item.tipoPeso;
        return itemEntity;
      }),
    });

    const guardada = await this.donacionRepo.save(entity);
    return this.donacionToDomain(guardada);
  }

  async findDonacionById(id: string): Promise<DonacionModel | null> {
    const entity = await this.donacionRepo.findOne({ where: { id } });
    return entity ? this.donacionToDomain(entity) : null;
  }

  async findDonacionByOfertaId(ofertaId: string): Promise<DonacionModel | null> {
    const entity = await this.donacionRepo.findOne({ where: { ofertaId } });
    return entity ? this.donacionToDomain(entity) : null;
  }

  async generarSiguienteCodigoDonacion(fecha: Date = new Date()): Promise<string> {
    const year = fecha.getFullYear();
    const patron = `DON-${year}-%`;
    const conteo = await this.donacionRepo
      .createQueryBuilder('donacion')
      .where('donacion.codigoDonacion LIKE :patron', { patron })
      .getCount();
    return `DON-${year}-${String(conteo + 1).padStart(4, '0')}`;
  }

  async searchDonaciones(
    filtros: FiltrosConsultaDonaciones,
  ): Promise<ResultadoPaginadoDonaciones<DonacionModel>> {
    const page = Number(filtros.page) || 1;
    const limit = Number(filtros.limit) || 10;
    const skip = (page - 1) * limit;

    const qb = this.donacionRepo.createQueryBuilder('donacion');
    qb.leftJoinAndSelect('donacion.items', 'items');

    if (filtros.donanteId) {
      qb.andWhere('donacion.donanteId = :donanteId', { donanteId: filtros.donanteId });
    }
    if (filtros.tipoPeso) {
      qb.andWhere('donacion.tipoPeso = :tipoPeso', { tipoPeso: filtros.tipoPeso });
    }

    qb.orderBy('donacion.fechaRecepcion', 'DESC');
    qb.skip(skip).take(limit);

    const [entities, total] = await qb.getManyAndCount();
    return {
      data: entities.map((e) => this.donacionToDomain(e)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async saveRecibo(recibo: ReciboDonacionModel): Promise<ReciboDonacionModel> {
    const entity = this.reciboRepo.create({
      id: recibo.id,
      codigoRecibo: recibo.codigoRecibo,
      donacionId: recibo.donacionId,
      codigoDonacion: recibo.codigoDonacion,
      donanteId: recibo.donanteId,
      nombreDonante: recibo.nombreDonante,
      tipoDonante: recibo.tipoDonante,
      pesoTotalKg: recibo.pesoTotalKg,
      tipoPeso: recibo.tipoPeso,
      fechaRecepcion: recibo.fechaRecepcion,
      items: recibo.items,
      advertencias: recibo.advertencias,
      tieneDatosIncompletos: recibo.tieneDatosIncompletos,
      emitidoPorId: recibo.emitidoPorId,
      fechaEmision: recibo.fechaEmision,
      observaciones: recibo.observaciones ?? null,
    });

    const guardado = await this.reciboRepo.save(entity);
    return this.reciboToDomain(guardado);
  }

  async findReciboByDonacionId(donacionId: string): Promise<ReciboDonacionModel | null> {
    const entity = await this.reciboRepo.findOne({ where: { donacionId } });
    return entity ? this.reciboToDomain(entity) : null;
  }

  async generarSiguienteCodigoRecibo(fecha: Date = new Date()): Promise<string> {
    const year = fecha.getFullYear();
    const patron = `REC-${year}-%`;
    const conteo = await this.reciboRepo
      .createQueryBuilder('recibo')
      .where('recibo.codigoRecibo LIKE :patron', { patron })
      .getCount();
    return `REC-${year}-${String(conteo + 1).padStart(4, '0')}`;
  }

  private reciboToDomain(e: ReciboDonacionEntity): ReciboDonacionModel {
    return new ReciboDonacionModel(
      e.id,
      e.codigoRecibo,
      e.donacionId,
      e.codigoDonacion,
      e.donanteId,
      e.nombreDonante,
      e.tipoDonante,
      Number(e.pesoTotalKg),
      e.tipoPeso,
      new Date(e.fechaRecepcion),
      e.items ?? [],
      e.advertencias ?? [],
      e.tieneDatosIncompletos,
      e.emitidoPorId,
      new Date(e.fechaEmision),
      e.observaciones,
      e.createdAt,
      e.updatedAt,
    );
  }

  private ofertaToDomain(e: OfertaDonacionEntity): OfertaDonacionModel {
    return new OfertaDonacionModel(
      e.id,
      e.codigoOferta,
      e.donanteId,
      e.nombreDonante,
      e.tipoDonante,
      e.contactoDonante,
      e.estado,
      e.items ?? [],
      e.notificacionCoordinadora,
      e.confirmacionDonante,
      e.motivoRechazo,
      e.capacidadVerificada,
      e.revisadaPorId,
      e.revisadaEn ? new Date(e.revisadaEn) : null,
      e.observaciones,
      e.createdAt,
      e.updatedAt,
    );
  }

  private donacionToDomain(e: DonacionEntity): DonacionModel {
    return new DonacionModel(
      e.id,
      e.codigoDonacion,
      e.ofertaId,
      e.donanteId,
      e.nombreDonante,
      e.tipoDonante,
      Number(e.pesoTotalKg),
      e.tipoPeso,
      (e.items ?? []).map(
        (i) =>
          new ItemDonacionModel(
            i.id,
            i.donacionId,
            i.nombreInsumo,
            i.categoria,
            Number(i.cantidadRecibida),
            i.unidadMedida,
            Number(i.pesoKg),
            i.tipoPeso,
          ),
      ),
      e.registradaPorId,
      new Date(e.fechaRecepcion),
      e.observaciones,
      e.createdAt,
      e.updatedAt,
    );
  }
}
