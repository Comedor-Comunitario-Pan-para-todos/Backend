import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  CONVOCATORIA_REPOSITORY_PORT,
  type ConvocatoriaFilterOptions,
  type ConvocatoriaPaginatedResult,
  type ConvocatoriaRepositoryPort,
} from '../../domain/ports/convocatoria-repository.port.js';
import { ConvocatoriaTurnoModel } from '../../domain/models/convocatoria-turno.model.js';

@Injectable()
export class ConsultarConvocatoriasUseCase {
  constructor(
    @Inject(CONVOCATORIA_REPOSITORY_PORT)
    private readonly convocatoriaRepo: ConvocatoriaRepositoryPort,
  ) {}

  async execute(options: ConvocatoriaFilterOptions): Promise<ConvocatoriaPaginatedResult> {
    return await this.convocatoriaRepo.findAll(options);
  }

  async findById(id: string): Promise<ConvocatoriaTurnoModel> {
    const convocatoria = await this.convocatoriaRepo.findById(id);
    if (!convocatoria) {
      throw new NotFoundException(`Convocatoria con ID ${id} no encontrada`);
    }
    return convocatoria;
  }
}
