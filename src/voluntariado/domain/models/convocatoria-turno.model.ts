import { EstadoConvocatoriaEnum } from '../../enums/estado-convocatoria.enum.js';
import { FranjaHorariaEnum } from '../../enums/franja-horaria.enum.js';

export class ConvocatoriaTurnoModel {
  id: string;
  fecha: string; // Formato AAAA-MM-DD
  franjaHoraria: FranjaHorariaEnum;
  horaInicio: string; // Formato HH:mm (24h, America/Bogota)
  horaFin: string; // Formato HH:mm (24h, America/Bogota)
  cuposTotales: number;
  cuposAsignados: number;
  estado: EstadoConvocatoriaEnum;
  creadoPorUsuarioId: string;
  creadoEn?: Date;
  actualizadoEn?: Date;

  creadoPorUsuario?: {
    id: string;
    nombreCompleto: string;
  };
}
