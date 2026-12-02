import { Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  ASIGNACION_TAREA_REPOSITORY_PORT,
  type AsignacionFilterOptions,
  type AsignacionTareaRepositoryPort,
} from '../../domain/ports/asignacion-tarea-repository.port.js';
import { AsignacionTareaModel } from '../../domain/models/asignacion-tarea.model.js';
import {
  INDUCCION_REPOSITORY_PORT,
  type InduccionRepositoryPort,
} from '../../../induccion/domain/ports/induccion-repository.port.js';
import { enriquecerChecklistInduccion } from '../helpers/checklist-induccion.helper.js';

@Injectable()
export class ConsultarAsignacionesUseCase {
  constructor(
    @Inject(ASIGNACION_TAREA_REPOSITORY_PORT)
    private readonly asignacionRepo: AsignacionTareaRepositoryPort,
    @Optional()
    @Inject(INDUCCION_REPOSITORY_PORT)
    private readonly induccionRepo?: InduccionRepositoryPort,
  ) {}

  async execute(options: AsignacionFilterOptions): Promise<AsignacionTareaModel[]> {
    const asignaciones = await this.asignacionRepo.findAll(options);
    return await enriquecerChecklistInduccion(this.induccionRepo, asignaciones);
  }

  async findById(id: string): Promise<AsignacionTareaModel> {
    const asignacion = await this.asignacionRepo.findById(id);
    if (!asignacion) {
      throw new NotFoundException(`Asignación con ID ${id} no encontrada`);
    }
    const [enriquecida] = await enriquecerChecklistInduccion(
      this.induccionRepo,
      [asignacion],
    );
    return enriquecida;
  }
}
