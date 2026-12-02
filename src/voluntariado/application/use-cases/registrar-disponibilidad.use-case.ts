import {
  BadRequestException,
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

export interface RegistrarDisponibilidadInput {
  convocatoriaId: string;
  voluntarioUsuarioId: string;
  observaciones?: string;
}

@Injectable()
export class RegistrarDisponibilidadUseCase {
  constructor(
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

    // 2. Registrar disponibilidad e incrementar cupo de forma atómica y transaccional (RF-13, #52)
    return await this.disponibilidadRepo.registrarConCupoAtomico({
      convocatoriaId,
      voluntarioUsuarioId,
      observaciones: observaciones !== undefined ? observaciones.trim() : null,
    });
  }
}
