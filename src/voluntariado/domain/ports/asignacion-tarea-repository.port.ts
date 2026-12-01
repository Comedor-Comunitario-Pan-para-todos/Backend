import { AsignacionTareaModel } from '../models/asignacion-tarea.model.js';
import { EstacionTrabajoEnum } from '../../enums/estacion-trabajo.enum.js';

export interface AsignacionFilterOptions {
  convocatoriaId?: string;
  voluntarioUsuarioId?: string;
  fecha?: string;
  estacionTrabajo?: EstacionTrabajoEnum;
  asistenciaConfirmada?: boolean;
}

export interface AsignacionTareaRepositoryPort {
  save(data: Partial<AsignacionTareaModel>): Promise<AsignacionTareaModel>;
  findById(id: string): Promise<AsignacionTareaModel | null>;
  findByDisponibilidadId(
    disponibilidadId: string,
  ): Promise<AsignacionTareaModel | null>;
  findAll(options: AsignacionFilterOptions): Promise<AsignacionTareaModel[]>;
  update(
    id: string,
    data: Partial<AsignacionTareaModel>,
  ): Promise<AsignacionTareaModel>;
}

export const ASIGNACION_TAREA_REPOSITORY_PORT = Symbol(
  'AsignacionTareaRepositoryPort',
);
