import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  ASIGNACION_TAREA_REPOSITORY_PORT,
  type AsignacionTareaRepositoryPort,
} from '../../domain/ports/asignacion-tarea-repository.port.js';
import {
  DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT,
  type DisponibilidadVoluntarioRepositoryPort,
} from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import {
  USUARIO_REPOSITORY_PORT,
  type UsuarioRepositoryPort,
} from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { AsignacionTareaModel } from '../../domain/models/asignacion-tarea.model.js';
import { EstacionTrabajoEnum } from '../../enums/estacion-trabajo.enum.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';
import {
  INDUCCION_REPOSITORY_PORT,
  type InduccionRepositoryPort,
} from '../../../induccion/domain/ports/induccion-repository.port.js';
import { haCompletadoChecklistInduccion } from '../helpers/checklist-induccion.helper.js';

export interface AsignarTareaInput {
  disponibilidadId: string;
  estacionTrabajo: EstacionTrabajoEnum;
  notasDesempeno?: string;
  coordinadoraUsuarioId: string;
}

@Injectable()
export class AsignarTareaUseCase {
  constructor(
    @Inject(ASIGNACION_TAREA_REPOSITORY_PORT)
    private readonly asignacionRepo: AsignacionTareaRepositoryPort,
    @Inject(DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT)
    private readonly disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort,
    @Inject(USUARIO_REPOSITORY_PORT)
    private readonly usuarioRepo: UsuarioRepositoryPort,
    @Optional()
    @Inject(INDUCCION_REPOSITORY_PORT)
    private readonly induccionRepo?: InduccionRepositoryPort,
  ) {}

  async execute(input: AsignarTareaInput): Promise<AsignacionTareaModel> {
    const {
      disponibilidadId,
      estacionTrabajo,
      notasDesempeno,
      coordinadoraUsuarioId,
    } = input;

    // 1. Validar que la coordinadora exista y esté activa
    const coordinadora = await this.usuarioRepo.findById(coordinadoraUsuarioId);
    if (!coordinadora) {
      throw new NotFoundException('El usuario que asigna la tarea no existe');
    }
    if (!coordinadora.activo) {
      throw new BadRequestException('El usuario que asigna la tarea se encuentra inactivo');
    }

    // 2. Validar existencia de la disponibilidad del voluntario
    const disponibilidad = await this.disponibilidadRepo.findById(disponibilidadId);
    if (!disponibilidad) {
      throw new NotFoundException(
        'La postulación de disponibilidad del voluntario no fue encontrada',
      );
    }

    // 3. Validar que la postulación no esté cancelada (409 para distinguir en frontend, RF-14 #54)
    if (disponibilidad.estado === EstadoDisponibilidadEnum.CANCELADO) {
      throw new ConflictException(
        'La postulación del voluntario fue cancelada y no se puede asignar puesto',
      );
    }

    // 4. Restricción 1:1 estricta: un voluntario postulado solo puede tener una estación asignada
    const asignacionExistente =
      await this.asignacionRepo.findByDisponibilidadId(disponibilidadId);
    if (asignacionExistente) {
      throw new ConflictException(
        'El voluntario ya cuenta con una estación de trabajo asignada para este turno',
      );
    }

    const checklistCompletado =
      (await haCompletadoChecklistInduccion(
        this.induccionRepo,
        disponibilidad.voluntarioUsuarioId,
      )) ?? false;

    // 5. Guardar la asignación de tarea
    const asignacion = await this.asignacionRepo.save({
      disponibilidadId,
      estacionTrabajo,
      asistenciaConfirmada: false,
      checklistInduccionCompletado: checklistCompletado,
      notasDesempeno: notasDesempeno?.trim() || null,
    });

    // 6. Actualizar el estado de la postulación a SELECCIONADO
    await this.disponibilidadRepo.update(disponibilidadId, {
      estado: EstadoDisponibilidadEnum.SELECCIONADO,
    });

    return asignacion;
  }
}
