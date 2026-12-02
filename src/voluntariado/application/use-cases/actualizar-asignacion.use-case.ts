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
  USUARIO_REPOSITORY_PORT,
  type UsuarioRepositoryPort,
} from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { AsignacionTareaModel } from '../../domain/models/asignacion-tarea.model.js';
import { EstacionTrabajoEnum } from '../../enums/estacion-trabajo.enum.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import {
  INDUCCION_REPOSITORY_PORT,
  type InduccionRepositoryPort,
} from '../../../induccion/domain/ports/induccion-repository.port.js';
import { haCompletadoChecklistInduccion } from '../helpers/checklist-induccion.helper.js';

export interface ActualizarAsignacionInput {
  asignacionId: string;
  estacionTrabajo: EstacionTrabajoEnum;
  notasDesempeno?: string;
  coordinadoraUsuarioId: string;
}

@Injectable()
export class ActualizarAsignacionUseCase {
  constructor(
    @Inject(ASIGNACION_TAREA_REPOSITORY_PORT)
    private readonly asignacionRepo: AsignacionTareaRepositoryPort,
    @Inject(USUARIO_REPOSITORY_PORT)
    private readonly usuarioRepo: UsuarioRepositoryPort,
    @Optional()
    @Inject(INDUCCION_REPOSITORY_PORT)
    private readonly induccionRepo?: InduccionRepositoryPort,
  ) {}

  async execute(input: ActualizarAsignacionInput): Promise<AsignacionTareaModel> {
    const {
      asignacionId,
      estacionTrabajo,
      notasDesempeno,
      coordinadoraUsuarioId,
    } = input;

    const coordinadora = await this.usuarioRepo.findById(coordinadoraUsuarioId);
    if (!coordinadora) {
      throw new NotFoundException('El usuario que actualiza la asignación no existe');
    }
    if (!coordinadora.activo) {
      throw new BadRequestException('El usuario que actualiza la asignación se encuentra inactivo');
    }

    const asignacion = await this.asignacionRepo.findById(asignacionId);
    if (!asignacion) {
      throw new NotFoundException('La asignación de tarea no fue encontrada');
    }

    if (asignacion.disponibilidad?.estado === EstadoDisponibilidadEnum.CANCELADO) {
      throw new ConflictException(
        'La postulación del voluntario fue cancelada y no se puede modificar el puesto',
      );
    }

    const checklistCompletado = await haCompletadoChecklistInduccion(
      this.induccionRepo,
      asignacion.disponibilidad?.voluntarioUsuarioId,
    );

    return await this.asignacionRepo.update(asignacionId, {
      estacionTrabajo,
      ...(notasDesempeno !== undefined
        ? { notasDesempeno: notasDesempeno.trim() || null }
        : {}),
      ...(checklistCompletado !== undefined
        ? { checklistInduccionCompletado: checklistCompletado }
        : {}),
    });
  }
}
