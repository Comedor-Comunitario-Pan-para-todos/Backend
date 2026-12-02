import { ModuloInduccionModel } from '../models/induccion.model.js';

export interface InduccionRepositoryPort {
  findAllModulosActivos(): Promise<ModuloInduccionModel[]>;
  findModuloActivoById(id: string): Promise<ModuloInduccionModel | null>;
  findModulosLeidosByUsuario(usuarioId: string): Promise<string[]>;
  setProgresoModulo(
    usuarioId: string,
    moduloId: string,
    leido: boolean,
  ): Promise<string[]>;
}

export const INDUCCION_REPOSITORY_PORT = Symbol('InduccionRepositoryPort');
