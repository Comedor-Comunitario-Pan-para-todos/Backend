import {
  BadRequestException,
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
import {
  INDUCCION_REPOSITORY_PORT,
  type InduccionRepositoryPort,
} from '../../../induccion/domain/ports/induccion-repository.port.js';
import { haCompletadoChecklistInduccion } from '../helpers/checklist-induccion.helper.js';

export interface MarcarAsistenciaInput {
  asignacionId: string;
  asistenciaConfirmada: boolean;
  notasDesempeno?: string;
  usuarioCoordinadoraId: string;
}

@Injectable()
export class MarcarAsistenciaUseCase {
  constructor(
    @Inject(ASIGNACION_TAREA_REPOSITORY_PORT)
    private readonly asignacionRepo: AsignacionTareaRepositoryPort,
    @Inject(USUARIO_REPOSITORY_PORT)
    private readonly usuarioRepo: UsuarioRepositoryPort,
    @Optional()
    @Inject(INDUCCION_REPOSITORY_PORT)
    private readonly induccionRepo?: InduccionRepositoryPort,
  ) {}

  async execute(input: MarcarAsistenciaInput): Promise<AsignacionTareaModel> {
    const {
      asignacionId,
      asistenciaConfirmada,
      notasDesempeno,
      usuarioCoordinadoraId,
    } = input;

    // 1. Validar existencia de la coordinadora
    const coordinadora = await this.usuarioRepo.findById(usuarioCoordinadoraId);
    if (!coordinadora || !coordinadora.activo) {
      throw new BadRequestException('Usuario coordinador no válido o inactivo');
    }

    // 2. Validar existencia de la asignación
    const asignacion = await this.asignacionRepo.findById(asignacionId);
    if (!asignacion) {
      throw new NotFoundException('Asignación de tarea no encontrada');
    }

    // 3. Actualizar asistencia y notas
    const notasActualizadas = notasDesempeno !== undefined
      ? notasDesempeno.trim() || null
      : asignacion.notasDesempeno;

    const checklistCompletado = await haCompletadoChecklistInduccion(
      this.induccionRepo,
      asignacion.disponibilidad?.voluntarioUsuarioId,
    );

    return await this.asignacionRepo.update(asignacionId, {
      asistenciaConfirmada,
      notasDesempeno: notasActualizadas,
      ...(checklistCompletado !== undefined
        ? { checklistInduccionCompletado: checklistCompletado }
        : {}),
    });
  }
}
