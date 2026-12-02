import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AsignacionTarea } from '../../../../entities/asignacion-tarea.entity.js';
import {
  AsignacionFilterOptions,
  AsignacionTareaRepositoryPort,
} from '../../../../domain/ports/asignacion-tarea-repository.port.js';
import { AsignacionTareaModel } from '../../../../domain/models/asignacion-tarea.model.js';
import { DisponibilidadVoluntarioModel } from '../../../../domain/models/disponibilidad-voluntario.model.js';
import { ConvocatoriaTurnoModel } from '../../../../domain/models/convocatoria-turno.model.js';

@Injectable()
export class AsignacionTareaTypeOrmAdapter
  implements AsignacionTareaRepositoryPort
{
  constructor(
    @InjectRepository(AsignacionTarea)
    private readonly repo: Repository<AsignacionTarea>,
  ) {}

  async save(
    data: Partial<AsignacionTareaModel>,
  ): Promise<AsignacionTareaModel> {
    const entity = this.repo.create({
      id: data.id,
      disponibilidadId: data.disponibilidadId,
      estacionTrabajo: data.estacionTrabajo,
      asistenciaConfirmada: data.asistenciaConfirmada ?? false,
      checklistInduccionCompletado: data.checklistInduccionCompletado ?? false,
      notasDesempeno: data.notasDesempeno,
    });

    const saved = await this.repo.save(entity);
    return this.toDomain(saved);
  }

  async findById(id: string): Promise<AsignacionTareaModel | null> {
    const found = await this.repo.findOne({
      where: { id },
      relations: {
        disponibilidad: {
          convocatoria: true,
          voluntario: true,
        },
      },
    });

    return found ? this.toDomain(found) : null;
  }

  async findByDisponibilidadId(
    disponibilidadId: string,
  ): Promise<AsignacionTareaModel | null> {
    const found = await this.repo.findOne({
      where: { disponibilidadId },
      relations: {
        disponibilidad: {
          convocatoria: true,
          voluntario: true,
        },
      },
    });

    return found ? this.toDomain(found) : null;
  }

  async findAll(
    options: AsignacionFilterOptions,
  ): Promise<AsignacionTareaModel[]> {
    const query = this.repo
      .createQueryBuilder('asig')
      .leftJoinAndSelect('asig.disponibilidad', 'disp')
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

    if (options.fecha) {
      query.andWhere('convocatoria.fecha = :fecha', {
        fecha: options.fecha,
      });
    }

    if (options.estacionTrabajo) {
      query.andWhere('asig.estacionTrabajo = :estacion', {
        estacion: options.estacionTrabajo,
      });
    }

    if (options.asistenciaConfirmada !== undefined) {
      query.andWhere('asig.asistenciaConfirmada = :asistencia', {
        asistencia: options.asistenciaConfirmada,
      });
    }

    query.orderBy('convocatoria.fecha', 'ASC').addOrderBy('asig.creadoEn', 'ASC');

    const list = await query.getMany();
    return list.map((item) => this.toDomain(item));
  }

  async update(
    id: string,
    data: Partial<AsignacionTareaModel>,
  ): Promise<AsignacionTareaModel> {
    await this.repo.update(id, {
      estacionTrabajo: data.estacionTrabajo,
      asistenciaConfirmada: data.asistenciaConfirmada,
      checklistInduccionCompletado: data.checklistInduccionCompletado,
      notasDesempeno: data.notasDesempeno,
    });

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Asignación ${id} no encontrada tras actualización`);
    }
    return updated;
  }

  private toDomain(entity: AsignacionTarea): AsignacionTareaModel {
    const model = new AsignacionTareaModel();
    model.id = entity.id;
    model.disponibilidadId = entity.disponibilidadId;
    model.estacionTrabajo = entity.estacionTrabajo;
    model.asistenciaConfirmada = entity.asistenciaConfirmada;
    model.checklistInduccionCompletado = entity.checklistInduccionCompletado;
    model.notasDesempeno = entity.notasDesempeno;
    model.creadoEn = entity.creadoEn;
    model.actualizadoEn = entity.actualizadoEn;

    if (entity.disponibilidad) {
      const dispModel = new DisponibilidadVoluntarioModel();
      dispModel.id = entity.disponibilidad.id;
      dispModel.convocatoriaId = entity.disponibilidad.convocatoriaId;
      dispModel.voluntarioUsuarioId = entity.disponibilidad.voluntarioUsuarioId;
      dispModel.estado = entity.disponibilidad.estado;
      dispModel.observaciones = entity.disponibilidad.observaciones;
      dispModel.fechaRegistro = entity.disponibilidad.fechaRegistro;
      dispModel.actualizadoEn = entity.disponibilidad.actualizadoEn;

      if (entity.disponibilidad.convocatoria) {
        const convModel = new ConvocatoriaTurnoModel();
        convModel.id = entity.disponibilidad.convocatoria.id;
        convModel.fecha = entity.disponibilidad.convocatoria.fecha;
        convModel.franjaHoraria = entity.disponibilidad.convocatoria.franjaHoraria;
        convModel.horaInicio = entity.disponibilidad.convocatoria.horaInicio;
        convModel.horaFin = entity.disponibilidad.convocatoria.horaFin;
        convModel.cuposTotales = entity.disponibilidad.convocatoria.cuposTotales;
        convModel.cuposAsignados = entity.disponibilidad.convocatoria.cuposAsignados;
        convModel.estado = entity.disponibilidad.convocatoria.estado;
        convModel.creadoPorUsuarioId = entity.disponibilidad.convocatoria.creadoPorUsuarioId;
        convModel.creadoEn = entity.disponibilidad.convocatoria.creadoEn;
        convModel.actualizadoEn = entity.disponibilidad.convocatoria.actualizadoEn;
        dispModel.convocatoria = convModel;
      }

      if (entity.disponibilidad.voluntario) {
        dispModel.voluntario = {
          id: entity.disponibilidad.voluntario.id,
          nombreCompleto: entity.disponibilidad.voluntario.nombreCompleto,
        };
      }

      model.disponibilidad = dispModel;
    }

    return model;
  }
}
