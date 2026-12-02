import { Inject, Injectable } from '@nestjs/common';
import {
  INDUCCION_REPOSITORY_PORT,
  type InduccionRepositoryPort,
} from '../../domain/ports/induccion-repository.port.js';
import { GuiaInduccionModel } from '../../domain/models/induccion.model.js';

@Injectable()
export class ConsultarInduccionUseCase {
  constructor(
    @Inject(INDUCCION_REPOSITORY_PORT)
    private readonly induccionRepo: InduccionRepositoryPort,
  ) {}

  async execute(usuarioId: string): Promise<GuiaInduccionModel> {
    const modulos = await this.induccionRepo.findAllModulosActivos();
    const idsActivos = new Set(modulos.map((m) => m.id));
    const leidos = await this.induccionRepo.findModulosLeidosByUsuario(usuarioId);
    const modulosLeidos = Array.from(new Set(leidos)).filter((id) => idsActivos.has(id));

    return {
      modulos,
      progreso: {
        modulosLeidos,
      },
    };
  }
}
