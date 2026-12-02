import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  INDUCCION_REPOSITORY_PORT,
  type InduccionRepositoryPort,
} from '../../domain/ports/induccion-repository.port.js';
import { ProgresoInduccionModel } from '../../domain/models/induccion.model.js';

export interface ActualizarProgresoInput {
  usuarioId: string;
  moduloId: string;
  leido: boolean;
}

@Injectable()
export class ActualizarProgresoInduccionUseCase {
  constructor(
    @Inject(INDUCCION_REPOSITORY_PORT)
    private readonly induccionRepo: InduccionRepositoryPort,
  ) {}

  async execute(input: ActualizarProgresoInput): Promise<ProgresoInduccionModel> {
    const modulo = await this.induccionRepo.findModuloActivoById(input.moduloId);
    if (!modulo) {
      throw new NotFoundException(
        `Módulo de inducción ${input.moduloId} no encontrado`,
      );
    }

    const leidos = await this.induccionRepo.setProgresoModulo(
      input.usuarioId,
      input.moduloId,
      input.leido,
    );

    const modulosActivos = await this.induccionRepo.findAllModulosActivos();
    const idsActivos = new Set(modulosActivos.map((m) => m.id));

    return {
      modulosLeidos: Array.from(new Set(leidos)).filter((id) => idsActivos.has(id)),
    };
  }
}
