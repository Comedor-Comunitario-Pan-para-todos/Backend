import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CONVOCATORIA_REPOSITORY_PORT,
  type ConvocatoriaRepositoryPort,
} from '../../domain/ports/convocatoria-repository.port.js';
import {
  DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT,
  type DisponibilidadVoluntarioRepositoryPort,
} from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import {
  USUARIO_REPOSITORY_PORT,
  type UsuarioRepositoryPort,
} from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { DisponibilidadVoluntarioModel } from '../../domain/models/disponibilidad-voluntario.model.js';
import { EstadoConvocatoriaEnum } from '../../enums/estado-convocatoria.enum.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

export interface CancelarDisponibilidadInput {
  disponibilidadId: string;
  solicitanteUsuarioId: string;
  motivo?: string;
}

@Injectable()
export class CancelarDisponibilidadUseCase {
  constructor(
    @Inject(CONVOCATORIA_REPOSITORY_PORT)
    private readonly convocatoriaRepo: ConvocatoriaRepositoryPort,
    @Inject(DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT)
    private readonly disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort,
    @Inject(USUARIO_REPOSITORY_PORT)
    private readonly usuarioRepo: UsuarioRepositoryPort,
  ) {}

  async execute(
    input: CancelarDisponibilidadInput,
  ): Promise<DisponibilidadVoluntarioModel> {
    const { disponibilidadId, solicitanteUsuarioId, motivo } = input;

    // 1. Validar existencia de la disponibilidad
    const disponibilidad = await this.disponibilidadRepo.findById(disponibilidadId);
    if (!disponibilidad) {
      throw new NotFoundException('La postulación de disponibilidad no fue encontrada');
    }

    // 2. Validar que no esté previamente cancelada
    if (disponibilidad.estado === EstadoDisponibilidadEnum.CANCELADO) {
      throw new BadRequestException('La postulación ya se encuentra cancelada');
    }

    // 3. Validar permisos: el propio voluntario o una coordinadora
    if (disponibilidad.voluntarioUsuarioId !== solicitanteUsuarioId) {
      const solicitante = await this.usuarioRepo.findById(solicitanteUsuarioId);
      if (!solicitante || solicitante.rol?.nombre !== RolEnum.COORDINADORA) {
        throw new ForbiddenException(
          'No tiene permisos para cancelar la postulación de otro voluntario',
        );
      }
    }

    // 4. Actualizar estado a CANCELADO
    const observacionActualizada = motivo
      ? `${disponibilidad.observaciones ? disponibilidad.observaciones + ' | ' : ''}Cancelado: ${motivo.trim()}`
      : disponibilidad.observaciones;

    const disponibilidadActualizada = await this.disponibilidadRepo.update(
      disponibilidad.id,
      {
        estado: EstadoDisponibilidadEnum.CANCELADO,
        observaciones: observacionActualizada,
      },
    );

    // 5. Decrementar cupos asignados en la convocatoria y reabrir si estaba completa
    const convocatoria = await this.convocatoriaRepo.findById(
      disponibilidad.convocatoriaId,
    );
    if (convocatoria) {
      const nuevosCuposAsignados = Math.max(0, convocatoria.cuposAsignados - 1);
      const nuevoEstado =
        convocatoria.estado === EstadoConvocatoriaEnum.COMPLETA
          ? EstadoConvocatoriaEnum.ABIERTA
          : convocatoria.estado;

      await this.convocatoriaRepo.update(convocatoria.id, {
        cuposAsignados: nuevosCuposAsignados,
        estado: nuevoEstado,
      });
    }

    return disponibilidadActualizada;
  }
}
