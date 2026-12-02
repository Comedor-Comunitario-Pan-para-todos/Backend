import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT,
  type DisponibilidadVoluntarioRepositoryPort,
} from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import {
  USUARIO_REPOSITORY_PORT,
  type UsuarioRepositoryPort,
} from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { DisponibilidadVoluntarioModel } from '../../domain/models/disponibilidad-voluntario.model.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';

export interface CancelarDisponibilidadInput {
  disponibilidadId: string;
  solicitanteUsuarioId: string;
  motivo: string;
}

@Injectable()
export class CancelarDisponibilidadUseCase {
  constructor(
    @Inject(DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT)
    private readonly disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort,
    @Inject(USUARIO_REPOSITORY_PORT)
    private readonly usuarioRepo: UsuarioRepositoryPort,
  ) {}

  async execute(
    input: CancelarDisponibilidadInput,
  ): Promise<DisponibilidadVoluntarioModel> {
    const { disponibilidadId, solicitanteUsuarioId, motivo } = input;

    // 1. Validar motivo obligatorio de hasta 200 caracteres (RF-13, #52)
    const motivoLimpio = motivo?.trim();
    if (!motivoLimpio) {
      throw new BadRequestException('El motivo de cancelación es obligatorio');
    }
    if (motivoLimpio.length > 200) {
      throw new BadRequestException(
        'El motivo de cancelación no puede superar los 200 caracteres',
      );
    }

    // 2. Validar existencia de la disponibilidad
    const disponibilidad = await this.disponibilidadRepo.findById(disponibilidadId);
    if (!disponibilidad) {
      throw new NotFoundException('La postulación de disponibilidad no fue encontrada');
    }

    // 3. Validar que no esté previamente cancelada
    if (disponibilidad.estado === EstadoDisponibilidadEnum.CANCELADO) {
      throw new BadRequestException('La postulación ya se encuentra cancelada');
    }

    // 4. Validar permisos: el propio voluntario o una coordinadora
    if (disponibilidad.voluntarioUsuarioId !== solicitanteUsuarioId) {
      const solicitante = await this.usuarioRepo.findById(solicitanteUsuarioId);
      if (!solicitante || solicitante.rol?.nombre !== RolEnum.COORDINADORA) {
        throw new ForbiddenException(
          'No tiene permisos para cancelar la postulación de otro voluntario',
        );
      }
    }

    // 5. Cancelar, limpiar asignación previa y liberar cupo de forma atómica (RF-13 #52, RF-14 #54)
    const observacionActualizada = `${
      disponibilidad.observaciones ? disponibilidad.observaciones + ' | ' : ''
    }Cancelado: ${motivoLimpio}`;

    return await this.disponibilidadRepo.cancelarConCupoAtomico({
      disponibilidadId: disponibilidad.id,
      observacionActualizada,
    });
  }
}
