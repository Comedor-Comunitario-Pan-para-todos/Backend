import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  ASIGNACION_TAREA_REPOSITORY_PORT,
  type AsignacionFilterOptions,
  type AsignacionTareaRepositoryPort,
} from '../../domain/ports/asignacion-tarea-repository.port.js';
import { AsignacionTareaModel } from '../../domain/models/asignacion-tarea.model.js';

@Injectable()
export class ConsultarAsignacionesUseCase {
  constructor(
    @Inject(ASIGNACION_TAREA_REPOSITORY_PORT)
    private readonly asignacionRepo: AsignacionTareaRepositoryPort,
  ) {}

  async execute(options: AsignacionFilterOptions): Promise<AsignacionTareaModel[]> {
    return await this.asignacionRepo.findAll(options);
  }

  async findById(id: string): Promise<AsignacionTareaModel> {
    const asignacion = await this.asignacionRepo.findById(id);
    if (!asignacion) {
      throw new NotFoundException(`Asignación con ID ${id} no encontrada`);
    }
    return asignacion;
  }
}
