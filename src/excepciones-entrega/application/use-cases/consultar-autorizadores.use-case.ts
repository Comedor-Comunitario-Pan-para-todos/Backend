import { Inject, Injectable } from '@nestjs/common';
import {
  USUARIO_REPOSITORY_PORT,
  type UsuarioRepositoryPort,
} from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { RolEnum } from '../../../usuarios/enums/rol.enum.js';
import { AutorizadorResumenDto } from '../../dto/excepcion-entrega.dto.js';

@Injectable()
export class ConsultarAutorizadoresUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY_PORT)
    private readonly usuarioRepo: UsuarioRepositoryPort,
  ) {}

  async execute(): Promise<AutorizadorResumenDto[]> {
    const result = await this.usuarioRepo.findAndPaginate({
      pagina: 1,
      limite: 100,
      rol: RolEnum.COORDINADORA,
      activo: true,
    });

    return result.data.map((usuario) => ({
      id: usuario.id,
      nombreCompleto: usuario.nombreCompleto,
    }));
  }
}
