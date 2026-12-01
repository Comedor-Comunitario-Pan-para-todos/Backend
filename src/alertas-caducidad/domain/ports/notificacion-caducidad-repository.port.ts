import type {
  NotificacionCaducidadModel,
  TipoNotificacionCaducidadEnum,
} from '../models/notificacion-caducidad.model.js';

export const NOTIFICACION_CADUCIDAD_REPOSITORY_PORT = Symbol(
  'NOTIFICACION_CADUCIDAD_REPOSITORY_PORT',
);

export interface FiltrosConsultaNotificaciones {
  tipo?: TipoNotificacionCaducidadEnum;
  leida?: boolean;
  page?: number;
  limit?: number;
}

export interface ResultadoPaginadoNotificaciones<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface NotificacionCaducidadRepositoryPort {
  save(notificacion: NotificacionCaducidadModel): Promise<NotificacionCaducidadModel>;
  findById(id: string): Promise<NotificacionCaducidadModel | null>;
  existePorLoteYTipo(loteId: string, tipo: TipoNotificacionCaducidadEnum): Promise<boolean>;
  search(
    filtros: FiltrosConsultaNotificaciones,
  ): Promise<ResultadoPaginadoNotificaciones<NotificacionCaducidadModel>>;
}
