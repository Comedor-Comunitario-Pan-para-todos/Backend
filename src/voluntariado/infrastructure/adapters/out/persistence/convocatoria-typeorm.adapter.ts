import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ConvocatoriaTurno } from '../../../../entities/convocatoria-turno.entity.js';
import { DisponibilidadVoluntario } from '../../../../entities/disponibilidad-voluntario.entity.js';
import { AsignacionTarea } from '../../../../entities/asignacion-tarea.entity.js';
import {
  ConvocatoriaFilterOptions,
  ConvocatoriaPaginatedResult,
  ConvocatoriaRepositoryPort,
} from '../../../../domain/ports/convocatoria-repository.port.js';
import { ConvocatoriaTurnoModel } from '../../../../domain/models/convocatoria-turno.model.js';
import { EstadoConvocatoriaEnum } from '../../../../enums/estado-convocatoria.enum.js';
import { EstadoDisponibilidadEnum } from '../../../../enums/estado-disponibilidad.enum.js';
import { FranjaHorariaEnum } from '../../../../enums/franja-horaria.enum.js';

@Injectable()
export class ConvocatoriaTypeOrmAdapter implements ConvocatoriaRepositoryPort {
  constructor(
    @InjectRepository(ConvocatoriaTurno)
    private readonly repo: Repository<ConvocatoriaTurno>,
  ) {}

  async save(data: Partial<ConvocatoriaTurnoModel>): Promise<ConvocatoriaTurnoModel> {
    const entity = this.repo.create({
      id: data.id,
      fecha: data.fecha,
      franjaHoraria: data.franjaHoraria,
      horaInicio: data.horaInicio,
      horaFin: data.horaFin,
      cuposTotales: data.cuposTotales,
      cuposAsignados: data.cuposAsignados ?? 0,
      estado: data.estado,
      creadoPorUsuarioId: data.creadoPorUsuarioId,
    });

    const saved = await this.repo.save(entity);
    return (await this.findById(saved.id)) ?? this.toDomain(saved);
  }

  async findById(id: string): Promise<ConvocatoriaTurnoModel | null> {
    const found = await this.repo.findOne({
      where: { id },
      relations: {
        creadoPorUsuario: true,
      },
    });

    return found ? this.toDomain(found) : null;
  }

  async findByFechaAndFranja(
    fecha: string,
    franjaHoraria: FranjaHorariaEnum,
  ): Promise<ConvocatoriaTurnoModel | null> {
    const found = await this.repo.findOne({
      where: { fecha, franjaHoraria },
      relations: {
        creadoPorUsuario: true,
      },
    });

    return found ? this.toDomain(found) : null;
  }

  async findAll(
    options: ConvocatoriaFilterOptions,
  ): Promise<ConvocatoriaPaginatedResult> {
    const page = options.page || 1;
    const limit = options.limit || 10;

    const query = this.repo
      .createQueryBuilder('convocatoria')
      .leftJoinAndSelect('convocatoria.creadoPorUsuario', 'creador');

    if (options.fecha) {
      query.andWhere('convocatoria.fecha = :fecha', { fecha: options.fecha });
    }

    if (options.desde) {
      query.andWhere('convocatoria.fecha >= :desde', { desde: options.desde });
    }

    if (options.hasta) {
      query.andWhere('convocatoria.fecha <= :hasta', { hasta: options.hasta });
    }

    if (options.franjaHoraria) {
      query.andWhere('convocatoria.franjaHoraria = :franja', {
        franja: options.franjaHoraria,
      });
    }

    if (options.estado) {
      query.andWhere('convocatoria.estado = :estado', {
        estado: options.estado,
      });
    } else {
      query.andWhere('convocatoria.estado != :estadoCancelada', {
        estadoCancelada: EstadoConvocatoriaEnum.CANCELADA,
      });
    }

    query.orderBy('convocatoria.fecha', 'ASC').addOrderBy('convocatoria.horaInicio', 'ASC');

    const total = await query.getCount();
    const data = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    return {
      data: data.map((item) => this.toDomain(item)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async update(
    id: string,
    data: Partial<ConvocatoriaTurnoModel>,
  ): Promise<ConvocatoriaTurnoModel> {
    const updates: Partial<ConvocatoriaTurno> = {};
    if (data.horaInicio !== undefined) updates.horaInicio = data.horaInicio;
    if (data.horaFin !== undefined) updates.horaFin = data.horaFin;
    if (data.cuposTotales !== undefined) updates.cuposTotales = data.cuposTotales;
    if (data.cuposAsignados !== undefined) updates.cuposAsignados = data.cuposAsignados;
    if (data.estado !== undefined) updates.estado = data.estado;
    if (data.creadoPorUsuarioId !== undefined) updates.creadoPorUsuarioId = data.creadoPorUsuarioId;

    await this.repo.update(id, updates);

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Convocatoria ${id} no encontrada tras actualización`);
    }
    return updated;
  }

  async cancelarAtomico(id: string): Promise<ConvocatoriaTurnoModel> {
    await this.repo.manager.transaction(async (manager) => {
      const conv = await manager.findOne(ConvocatoriaTurno, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!conv) {
        throw new NotFoundException('La convocatoria seleccionada no existe');
      }
      if (conv.estado === EstadoConvocatoriaEnum.CANCELADA) {
        throw new BadRequestException('La convocatoria ya se encuentra cancelada');
      }

      const disponibilidades = await manager.find(DisponibilidadVoluntario, {
        where: { convocatoriaId: id },
      });

      const dispIds = disponibilidades.map((d) => d.id);
      if (dispIds.length > 0) {
        await manager.delete(AsignacionTarea, { disponibilidadId: In(dispIds) });
        await manager.update(
          DisponibilidadVoluntario,
          { convocatoriaId: id },
          { estado: EstadoDisponibilidadEnum.CANCELADO },
        );
      }

      conv.estado = EstadoConvocatoriaEnum.CANCELADA;
      conv.cuposAsignados = 0;
      await manager.save(ConvocatoriaTurno, conv);
    });

    const updated = await this.findById(id);
    if (!updated) {
      throw new NotFoundException('La convocatoria seleccionada no existe');
    }
    return updated;
  }

  private toDomain(entity: ConvocatoriaTurno): ConvocatoriaTurnoModel {
    const model = new ConvocatoriaTurnoModel();
    model.id = entity.id;
    model.fecha = entity.fecha;
    model.franjaHoraria = entity.franjaHoraria;
    model.horaInicio = entity.horaInicio;
    model.horaFin = entity.horaFin;
    model.cuposTotales = entity.cuposTotales;
    model.cuposAsignados = entity.cuposAsignados;
    model.estado = entity.estado;
    model.creadoPorUsuarioId = entity.creadoPorUsuarioId;
    model.creadoEn = entity.creadoEn;
    model.actualizadoEn = entity.actualizadoEn;

    if (entity.creadoPorUsuario) {
      model.creadoPorUsuario = {
        id: entity.creadoPorUsuario.id,
        nombreCompleto: entity.creadoPorUsuario.nombreCompleto,
      };
    }

    return model;
  }
}
