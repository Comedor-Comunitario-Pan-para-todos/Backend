import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DisponibilidadVoluntario } from '../../../../entities/disponibilidad-voluntario.entity.js';
import { ConvocatoriaTurno } from '../../../../entities/convocatoria-turno.entity.js';
import { AsignacionTarea } from '../../../../entities/asignacion-tarea.entity.js';
import {
  CancelarDisponibilidadAtomicaInput,
  DisponibilidadFilterOptions,
  DisponibilidadVoluntarioRepositoryPort,
  RegistrarDisponibilidadAtomicaInput,
} from '../../../../domain/ports/disponibilidad-voluntario-repository.port.js';
import { DisponibilidadVoluntarioModel } from '../../../../domain/models/disponibilidad-voluntario.model.js';
import { ConvocatoriaTurnoModel } from '../../../../domain/models/convocatoria-turno.model.js';
import { EstadoConvocatoriaEnum } from '../../../../enums/estado-convocatoria.enum.js';
import { EstadoDisponibilidadEnum } from '../../../../enums/estado-disponibilidad.enum.js';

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
    return (await this.findById(saved.id)) ?? this.toDomain(saved);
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

  async registrarConCupoAtomico(
    input: RegistrarDisponibilidadAtomicaInput,
  ): Promise<DisponibilidadVoluntarioModel> {
    const { convocatoriaId, voluntarioUsuarioId, observaciones } = input;

    const disponibilidadId = await this.repo.manager.transaction(async (manager) => {
      const convocatoria = await manager.findOne(ConvocatoriaTurno, {
        where: { id: convocatoriaId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!convocatoria) {
        throw new NotFoundException('La convocatoria seleccionada no existe');
      }

      if (convocatoria.estado !== EstadoConvocatoriaEnum.ABIERTA) {
        throw new BadRequestException(
          `La convocatoria no está disponible para postulaciones (Estado: ${convocatoria.estado})`,
        );
      }

      if (convocatoria.cuposAsignados >= convocatoria.cuposTotales) {
        throw new BadRequestException('No hay cupos disponibles para esta convocatoria');
      }

      const previa = await manager.findOne(DisponibilidadVoluntario, {
        where: { convocatoriaId, voluntarioUsuarioId },
        lock: { mode: 'pessimistic_write' },
      });

      let savedDisp: DisponibilidadVoluntario;

      if (previa) {
        if (
          previa.estado === EstadoDisponibilidadEnum.POSTULADO ||
          previa.estado === EstadoDisponibilidadEnum.SELECCIONADO
        ) {
          throw new ConflictException(
            'El voluntario ya se encuentra registrado en esta convocatoria',
          );
        }

        previa.estado = EstadoDisponibilidadEnum.POSTULADO;
        previa.observaciones =
          observaciones !== undefined ? observaciones : previa.observaciones;
        savedDisp = await manager.save(DisponibilidadVoluntario, previa);
      } else {
        const nueva = manager.create(DisponibilidadVoluntario, {
          convocatoriaId,
          voluntarioUsuarioId,
          estado: EstadoDisponibilidadEnum.POSTULADO,
          observaciones: observaciones ?? null,
        });
        savedDisp = await manager.save(DisponibilidadVoluntario, nueva);
      }

      const nuevosCuposAsignados = convocatoria.cuposAsignados + 1;
      convocatoria.cuposAsignados = nuevosCuposAsignados;
      convocatoria.estado =
        nuevosCuposAsignados >= convocatoria.cuposTotales
          ? EstadoConvocatoriaEnum.COMPLETA
          : EstadoConvocatoriaEnum.ABIERTA;
      await manager.save(ConvocatoriaTurno, convocatoria);

      return savedDisp.id;
    });

    const hydrated = await this.findById(disponibilidadId);
    if (!hydrated) {
      throw new NotFoundException('No se pudo recuperar la disponibilidad registrada');
    }
    return hydrated;
  }

  async cancelarConCupoAtomico(
    input: CancelarDisponibilidadAtomicaInput,
  ): Promise<DisponibilidadVoluntarioModel> {
    const { disponibilidadId, observacionActualizada } = input;

    await this.repo.manager.transaction(async (manager) => {
      const disp = await manager.findOne(DisponibilidadVoluntario, {
        where: { id: disponibilidadId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!disp) {
        throw new NotFoundException('La postulación de disponibilidad no fue encontrada');
      }

      if (disp.estado === EstadoDisponibilidadEnum.CANCELADO) {
        throw new BadRequestException('La postulación ya se encuentra cancelada');
      }

      // Quitar asignación de tarea previa si el voluntario ya tenía puesto asignado (RF-14, #54)
      await manager.delete(AsignacionTarea, { disponibilidadId: disp.id });

      disp.estado = EstadoDisponibilidadEnum.CANCELADO;
      if (observacionActualizada !== undefined) {
        disp.observaciones = observacionActualizada;
      }
      await manager.save(DisponibilidadVoluntario, disp);

      const convocatoria = await manager.findOne(ConvocatoriaTurno, {
        where: { id: disp.convocatoriaId },
        lock: { mode: 'pessimistic_write' },
      });

      if (convocatoria) {
        convocatoria.cuposAsignados = Math.max(0, convocatoria.cuposAsignados - 1);
        if (convocatoria.estado === EstadoConvocatoriaEnum.COMPLETA) {
          convocatoria.estado = EstadoConvocatoriaEnum.ABIERTA;
        }
        await manager.save(ConvocatoriaTurno, convocatoria);
      }
    });

    const hydrated = await this.findById(disponibilidadId);
    if (!hydrated) {
      throw new NotFoundException('La postulación de disponibilidad no fue encontrada');
    }
    return hydrated;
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
      convModel.horaInicio = entity.convocatoria.horaInicio;
      convModel.horaFin = entity.convocatoria.horaFin;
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
      };
    }

    return model;
  }
}
