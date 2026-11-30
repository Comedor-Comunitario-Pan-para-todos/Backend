import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DisponibilidadVoluntario } from '../../../../entities/disponibilidad-voluntario.entity.js';
import {
  DisponibilidadFilterOptions,
  DisponibilidadVoluntarioRepositoryPort,
} from '../../../../domain/ports/disponibilidad-voluntario-repository.port.js';
import { DisponibilidadVoluntarioModel } from '../../../../domain/models/disponibilidad-voluntario.model.js';
import { ConvocatoriaTurnoModel } from '../../../../domain/models/convocatoria-turno.model.js';

@Injectable()
export class DisponibilidadVoluntarioTypeOrmAdapter
  implements DisponibilidadVoluntarioRepositoryPort
{
  constructor(
    @InjectRepository(DisponibilidadVoluntario)
    private readonly repo: Repository<DisponibilidadVoluntario>,
  ) {}

  async save(
    data: Partial<DisponibilidadVoluntarioModel>,
  ): Promise<DisponibilidadVoluntarioModel> {
    const entity = this.repo.create({
      id: data.id,
      convocatoriaId: data.convocatoriaId,
      voluntarioUsuarioId: data.voluntarioUsuarioId,
      estado: data.estado,
      observaciones: data.observaciones,
    });

    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async findById(id: string): Promise<DisponibilidadVoluntarioModel | null> {
    const found = await this.repo.findOne({
      where: { id },
      relations: {
        convocatoria: true,
        voluntario: true,
      },
    });

    return found ? this.toDomain(found) : null;
  }

  async findByConvocatoriaAndVoluntario(
    convocatoriaId: string,
    voluntarioUsuarioId: string,
  ): Promise<DisponibilidadVoluntarioModel | null> {
    const found = await this.repo.findOne({
      where: { convocatoriaId, voluntarioUsuarioId },
      relations: {
        convocatoria: true,
        voluntario: true,
      },
    });

    return found ? this.toDomain(found) : null;
  }

  async findAll(
    options: DisponibilidadFilterOptions,
  ): Promise<DisponibilidadVoluntarioModel[]> {
    const query = this.repo
      .createQueryBuilder('disp')
      .leftJoinAndSelect('disp.convocatoria', 'convocatoria')
      .leftJoinAndSelect('disp.voluntario', 'voluntario');

    if (options.convocatoriaId) {
      query.andWhere('disp.convocatoriaId = :convocatoriaId', {
        convocatoriaId: options.convocatoriaId,
      });
    }

    if (options.voluntarioUsuarioId) {
      query.andWhere('disp.voluntarioUsuarioId = :voluntarioId', {
        voluntarioId: options.voluntarioUsuarioId,
      });
    }

    if (options.estado) {
      query.andWhere('disp.estado = :estado', {
        estado: options.estado,
      });
    }

    query.orderBy('disp.fechaRegistro', 'ASC');

    const list = await query.getMany();
    return list.map((item) => this.toDomain(item));
  }

  async update(
    id: string,
    data: Partial<DisponibilidadVoluntarioModel>,
  ): Promise<DisponibilidadVoluntarioModel> {
    await this.repo.update(id, {
      estado: data.estado,
      observaciones: data.observaciones,
    });

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Disponibilidad ${id} no encontrada tras actualización`);
    }
    return updated;
  }

  private toDomain(
    entity: DisponibilidadVoluntario,
  ): DisponibilidadVoluntarioModel {
    const model = new DisponibilidadVoluntarioModel();
    model.id = entity.id;
    model.convocatoriaId = entity.convocatoriaId;
    model.voluntarioUsuarioId = entity.voluntarioUsuarioId;
    model.estado = entity.estado;
    model.observaciones = entity.observaciones;
    model.fechaRegistro = entity.fechaRegistro;
    model.actualizadoEn = entity.actualizadoEn;

    if (entity.convocatoria) {
      const convModel = new ConvocatoriaTurnoModel();
      convModel.id = entity.convocatoria.id;
      convModel.fecha = entity.convocatoria.fecha;
      convModel.franjaHoraria = entity.convocatoria.franjaHoraria;
      convModel.cuposTotales = entity.convocatoria.cuposTotales;
      convModel.cuposAsignados = entity.convocatoria.cuposAsignados;
      convModel.estado = entity.convocatoria.estado;
      convModel.creadoPorUsuarioId = entity.convocatoria.creadoPorUsuarioId;
      convModel.creadoEn = entity.convocatoria.creadoEn;
      convModel.actualizadoEn = entity.convocatoria.actualizadoEn;
      model.convocatoria = convModel;
    }

    if (entity.voluntario) {
      model.voluntario = {
        id: entity.voluntario.id,
        nombreCompleto: entity.voluntario.nombreCompleto,
        email: entity.voluntario.email,
      };
    }

    return model;
  }
}
