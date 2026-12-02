export enum TipoEquipoRefrigeracion {
  NEVERA = 'NEVERA',
  CONGELADOR = 'CONGELADOR',
}

export interface DatosEquipoRefrigeracion {
  nombre: string;
  tipo: TipoEquipoRefrigeracion;
}

export interface EquipoRefrigeracion {
  id: string;
  nombre: string;
  tipo: TipoEquipoRefrigeracion;
  activo: boolean;
}

export interface ReporteIncidente {
  equipoId: string;
  temperaturaObservada?: number | null;
  minutosTranscurridos: number;
  insumosAfectados: string[];
  accionCorrectiva: string;
}

export interface IncidenteCadenaFrio extends ReporteIncidente {
  temperaturaObservada: number | null;
  id: string;
  reportadoPorId: string;
  registradoEn: Date;
}
