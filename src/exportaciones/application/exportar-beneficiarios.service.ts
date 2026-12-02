import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  EXPORTACIONES_REPOSITORIO,
  GENERADOR_EXCEL,
  type ExportacionesRepositorio,
  type FiltrosExportacion,
  type GeneradorExcel,
  type ResumenExportacion,
} from '../domain/exportaciones.js';

@Injectable()
export class ExportarBeneficiariosService {
  constructor(
    @Inject(EXPORTACIONES_REPOSITORIO)
    private readonly repositorio: ExportacionesRepositorio,
    @Inject(GENERADOR_EXCEL) private readonly excel: GeneradorExcel,
  ) {}

  async resumir(filtros: FiltrosExportacion): Promise<ResumenExportacion> {
    this.validarRango(filtros);
    const { asistieron, filas } =
      await this.repositorio.consultarAsistencia(filtros);
    return {
      asistieron,
      incluidas: filas.length,
      excluidas: asistieron - filas.length,
    };
  }

  async ejecutar(filtros: FiltrosExportacion, usuarioId: string) {
    this.validarRango(filtros);
    const filas = filtros.responsabilidadAceptada
      ? (await this.repositorio.consultarAsistencia(filtros)).filas
      : await this.repositorio.buscarBeneficiarios(filtros);
    const archivo = await (filtros.responsabilidadAceptada
      ? this.excel.generar(filas, true)
      : this.excel.generar(filas));
    await this.repositorio.auditar(usuarioId, filas.length, filtros);
    return archivo;
  }

  private validarRango(filtros: FiltrosExportacion) {
    if (filtros.desde && filtros.hasta && filtros.desde > filtros.hasta) {
      throw new BadRequestException('desde debe ser anterior o igual a hasta');
    }
  }
}
