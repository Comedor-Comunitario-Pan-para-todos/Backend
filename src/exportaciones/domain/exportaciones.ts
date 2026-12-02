export interface FiltrosExportacion {
  desde?: string;
  hasta?: string;
  responsabilidadAceptada?: true;
}

export interface FilaBeneficiario {
  nombres: string;
  apellidos: string;
  visitas?: number;
}

export interface ResumenExportacion {
  asistieron: number;
  incluidas: number;
  excluidas: number;
}

export interface ExportacionesRepositorio {
  consultarAsistencia(filtros: FiltrosExportacion): Promise<{
    asistieron: number;
    filas: FilaBeneficiario[];
  }>;
  buscarBeneficiarios(filtros: FiltrosExportacion): Promise<FilaBeneficiario[]>;
  auditar(
    usuarioId: string,
    total: number,
    filtros: FiltrosExportacion,
  ): Promise<void>;
}

export interface GeneradorExcel {
  generar(filas: FilaBeneficiario[], incluirVisitas?: boolean): Promise<Buffer>;
}

export const EXPORTACIONES_REPOSITORIO = Symbol('EXPORTACIONES_REPOSITORIO');
export const GENERADOR_EXCEL = Symbol('GENERADOR_EXCEL');
