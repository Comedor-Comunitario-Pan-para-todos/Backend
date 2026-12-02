import { DisponibilidadVoluntarioModel } from '../models/disponibilidad-voluntario.model.js';
import { EstadoDisponibilidadEnum } from '../../enums/estado-disponibilidad.enum.js';

export interface DisponibilidadFilterOptions {
  convocatoriaId?: string;
  voluntarioUsuarioId?: string;
  estado?: EstadoDisponibilidadEnum;
}

export interface RegistrarDisponibilidadAtomicaInput {
  convocatoriaId: string;
  voluntarioUsuarioId: string;
  observaciones?: string | null;
}

export interface CancelarDisponibilidadAtomicaInput {
  disponibilidadId: string;
  observacionActualizada?: string | null;
}

export interface DisponibilidadVoluntarioRepositoryPort {
  save(
    data: Partial<DisponibilidadVoluntarioModel>,
  ): Promise<DisponibilidadVoluntarioModel>;
  findById(id: string): Promise<DisponibilidadVoluntarioModel | null>;
  findByConvocatoriaAndVoluntario(
    convocatoriaId: string,
    voluntarioUsuarioId: string,
  ): Promise<DisponibilidadVoluntarioModel | null>;
  findAll(
    options: DisponibilidadFilterOptions,
  ): Promise<DisponibilidadVoluntarioModel[]>;
  update(
    id: string,
    data: Partial<DisponibilidadVoluntarioModel>,
  ): Promise<DisponibilidadVoluntarioModel>;
  registrarConCupoAtomico(
    input: RegistrarDisponibilidadAtomicaInput,
  ): Promise<DisponibilidadVoluntarioModel>;
  cancelarConCupoAtomico(
    input: CancelarDisponibilidadAtomicaInput,
  ): Promise<DisponibilidadVoluntarioModel>;
}

export const DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT = Symbol(
  'DisponibilidadVoluntarioRepositoryPort',
);
