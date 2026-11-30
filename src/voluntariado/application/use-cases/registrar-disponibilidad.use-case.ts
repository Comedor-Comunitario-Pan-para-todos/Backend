import {
  BadRequestException,
  ConflictException,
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

export interface RegistrarDisponibilidadInput {
  convocatoriaId: string;
  voluntarioUsuarioId: string;
  observaciones?: string;
}

@Injectable()
export class RegistrarDisponibilidadUseCase {
  constructor(
    @Inject(CONVOCATORIA_REPOSITORY_PORT)
    private readonly convocatoriaRepo: ConvocatoriaRepositoryPort,
    @Inject(DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT)
    private readonly disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort,
    @Inject(USUARIO_REPOSITORY_PORT)
    private readonly usuarioRepo: UsuarioRepositoryPort,
  ) {}

  async execute(
    input: RegistrarDisponibilidadInput,
  ): Promise<DisponibilidadVoluntarioModel> {
    const { convocatoriaId, voluntarioUsuarioId, observaciones } = input;

    // 1. Validar existencia del voluntario y que esté activo
    const voluntario = await this.usuarioRepo.findById(voluntarioUsuarioId);
    if (!voluntario) {
      throw new NotFoundException('El usuario voluntario no existe');
    }
    if (!voluntario.activo) {
      throw new BadRequestException('El usuario voluntario se encuentra inactivo');
    }

    // 2. Validar existencia de la convocatoria
    const convocatoria = await this.convocatoriaRepo.findById(convocatoriaId);
    if (!convocatoria) {
      throw new NotFoundException('La convocatoria seleccionada no existe');
    }

    // 3. Validar estado de la convocatoria
    if (convocatoria.estado !== EstadoConvocatoriaEnum.ABIERTA) {
      throw new BadRequestException(
        `La convocatoria no está disponible para postulaciones (Estado: ${convocatoria.estado})`,
      );
    }

    // 4. Validar disponibilidad de cupos
    if (convocatoria.cuposAsignados >= convocatoria.cuposTotales) {
      throw new BadRequestException('No hay cupos disponibles para esta convocatoria');
    }

    // 5. Validar que el voluntario no esté previamente postulado
    const previa = await this.disponibilidadRepo.findByConvocatoriaAndVoluntario(
      convocatoriaId,
      voluntarioUsuarioId,
    );

    let resultado: DisponibilidadVoluntarioModel;

    if (previa) {
      if (
        previa.estado === EstadoDisponibilidadEnum.POSTULADO ||
        previa.estado === EstadoDisponibilidadEnum.SELECCIONADO
      ) {
        throw new ConflictException(
          'El voluntario ya se encuentra registrado en esta convocatoria',
        );
      }

      // Si estaba cancelado, reactivar postulación
      resultado = await this.disponibilidadRepo.update(previa.id, {
        estado: EstadoDisponibilidadEnum.POSTULADO,
        observaciones: observaciones?.trim() ?? previa.observaciones,
      });
    } else {
      // Nueva postulación
      resultado = await this.disponibilidadRepo.save({
        convocatoriaId,
        voluntarioUsuarioId,
        estado: EstadoDisponibilidadEnum.POSTULADO,
        observaciones: observaciones?.trim() || null,
      });
    }

    // 6. Incrementar cupos asignados y actualizar estado si se llenan los cupos
    const nuevosCuposAsignados = convocatoria.cuposAsignados + 1;
    const nuevoEstado =
      nuevosCuposAsignados >= convocatoria.cuposTotales
        ? EstadoConvocatoriaEnum.COMPLETA
        : EstadoConvocatoriaEnum.ABIERTA;

    await this.convocatoriaRepo.update(convocatoria.id, {
      cuposAsignados: nuevosCuposAsignados,
      estado: nuevoEstado,
    });

    return resultado;
  }
}
