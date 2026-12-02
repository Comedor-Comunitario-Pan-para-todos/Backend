import { Inject, Injectable } from '@nestjs/common';
import {
  CONVOCATORIA_REPOSITORY_PORT,
  type ConvocatoriaRepositoryPort,
} from '../../domain/ports/convocatoria-repository.port.js';
import { ConvocatoriaTurnoModel } from '../../domain/models/convocatoria-turno.model.js';

@Injectable()
export class CancelarConvocatoriaUseCase {
  constructor(
    @Inject(CONVOCATORIA_REPOSITORY_PORT)
    private readonly convocatoriaRepo: ConvocatoriaRepositoryPort,
  ) {}

  async execute(convocatoriaId: string): Promise<ConvocatoriaTurnoModel> {
    return await this.convocatoriaRepo.cancelarAtomico(convocatoriaId);
  }
}
