import { ConvocatoriaTurnoModel } from '../models/convocatoria-turno.model.js';
import { EstadoConvocatoriaEnum } from '../../enums/estado-convocatoria.enum.js';
import { FranjaHorariaEnum } from '../../enums/franja-horaria.enum.js';

export interface ConvocatoriaFilterOptions {
  page?: number;
  limit?: number;
  fecha?: string;
  desde?: string;
  hasta?: string;
  franjaHoraria?: FranjaHorariaEnum;
  estado?: EstadoConvocatoriaEnum;
}

export interface ConvocatoriaPaginatedResult {
  data: ConvocatoriaTurnoModel[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ConvocatoriaRepositoryPort {
  save(data: Partial<ConvocatoriaTurnoModel>): Promise<ConvocatoriaTurnoModel>;
  findById(id: string): Promise<ConvocatoriaTurnoModel | null>;
  findByFechaAndFranja(
    fecha: string,
    franjaHoraria: FranjaHorariaEnum,
  ): Promise<ConvocatoriaTurnoModel | null>;
  findAll(options: ConvocatoriaFilterOptions): Promise<ConvocatoriaPaginatedResult>;
  update(
    id: string,
    data: Partial<ConvocatoriaTurnoModel>,
  ): Promise<ConvocatoriaTurnoModel>;
  cancelarAtomico(id: string): Promise<ConvocatoriaTurnoModel>;
}

export const CONVOCATORIA_REPOSITORY_PORT = Symbol('ConvocatoriaRepositoryPort');
