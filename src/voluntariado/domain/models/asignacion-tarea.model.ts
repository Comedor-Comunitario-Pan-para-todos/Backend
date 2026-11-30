import { EstacionTrabajoEnum } from '../../enums/estacion-trabajo.enum.js';
import { DisponibilidadVoluntarioModel } from './disponibilidad-voluntario.model.js';

export class AsignacionTareaModel {
  id: string;
  disponibilidadId: string;
  estacionTrabajo: EstacionTrabajoEnum;
  asistenciaConfirmada: boolean;
  checklistInduccionCompletado: boolean;
  notasDesempeno?: string | null;
  creadoEn?: Date;
  actualizadoEn?: Date;

  disponibilidad?: DisponibilidadVoluntarioModel;
}
