import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';
import { ConvocatoriaTurnoModel } from './convocatoria-turno.model.js';

export class DisponibilidadVoluntarioModel {
  id: string;
  convocatoriaId: string;
  voluntarioUsuarioId: string;
  estado: EstadoDisponibilidadEnum;
  observaciones?: string | null;
  fechaRegistro?: Date;
  actualizadoEn?: Date;

  convocatoria?: ConvocatoriaTurnoModel;
  voluntario?: {
    id: string;
    nombreCompleto: string;
    email: string;
  };
}
