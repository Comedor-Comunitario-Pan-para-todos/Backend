import type {
  DonacionModel,
  EstadoOfertaDonacionEnum,
  OfertaDonacionModel,
} from '../models/donacion.model.js';

export const DONACION_REPOSITORY_PORT = Symbol('DONACION_REPOSITORY_PORT');

export interface FiltrosConsultaOfertas {
  estado?: EstadoOfertaDonacionEnum;
  donanteId?: string;
  page?: number;
  limit?: number;
}

export interface FiltrosConsultaDonaciones {
  donanteId?: string;
  tipoPeso?: string;
  page?: number;
  limit?: number;
}

export interface ResultadoPaginadoDonaciones<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DonacionRepositoryPort {
  saveOferta(oferta: OfertaDonacionModel): Promise<OfertaDonacionModel>;
  findOfertaById(id: string): Promise<OfertaDonacionModel | null>;
  generarSiguienteCodigoOferta(fecha?: Date): Promise<string>;
  searchOfertas(
    filtros: FiltrosConsultaOfertas,
  ): Promise<ResultadoPaginadoDonaciones<OfertaDonacionModel>>;

  saveDonacion(donacion: DonacionModel): Promise<DonacionModel>;
  findDonacionById(id: string): Promise<DonacionModel | null>;
  findDonacionByOfertaId(ofertaId: string): Promise<DonacionModel | null>;
  generarSiguienteCodigoDonacion(fecha?: Date): Promise<string>;
  searchDonaciones(
    filtros: FiltrosConsultaDonaciones,
  ): Promise<ResultadoPaginadoDonaciones<DonacionModel>>;
}
