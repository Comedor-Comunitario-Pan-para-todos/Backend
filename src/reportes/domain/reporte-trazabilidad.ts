export type AlcanceTrazabilidad = 'GLOBAL' | 'PROPIO_DONANTE';

export interface BalanceTrazabilidadPorUnidad {
  unidadMedida: string;
  recibido: number;
  usado: number;
  descartado: number;
}

export interface ReporteTrazabilidad {
  periodo: string;
  alcance: AlcanceTrazabilidad;
  totalDonacionesRecibidas: number;
  pesoTotalRecibidoKg: number;
  totalMovimientosUso: number;
  totalDescartesRegistrados: number;
  resumenPorUnidad: BalanceTrazabilidadPorUnidad[];
}

export interface ConsultaTrazabilidadParams {
  periodo: string;
  usuarioId: string;
  alcance: AlcanceTrazabilidad;
}

export interface ReporteTrazabilidadRepositorio {
  consultarTrazabilidad(params: ConsultaTrazabilidadParams): Promise<ReporteTrazabilidad>;
}

export const REPORTE_TRAZABILIDAD_REPOSITORIO = Symbol(
  'REPORTE_TRAZABILIDAD_REPOSITORIO',
);
