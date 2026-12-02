import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { RolEnum } from '../../usuarios/enums/rol.enum.js';
import {
  REPORTE_TRAZABILIDAD_REPOSITORIO,
  type AlcanceTrazabilidad,
  type ReporteTrazabilidad,
  type ReporteTrazabilidadRepositorio,
} from '../domain/reporte-trazabilidad.js';

@Injectable()
export class ReporteTrazabilidadService {
  constructor(
    @Inject(REPORTE_TRAZABILIDAD_REPOSITORIO)
    private readonly repositorio: ReporteTrazabilidadRepositorio,
  ) {}

  async consultar(
    periodo: string,
    usuarioId: string,
    rolNombre: string,
  ): Promise<ReporteTrazabilidad> {
    let alcance: AlcanceTrazabilidad;

    if (
      rolNombre === RolEnum.COORDINADORA ||
      rolNombre === RolEnum.PRESIDENTE_JAC
    ) {
      alcance = 'GLOBAL';
    } else if (rolNombre === RolEnum.DONANTE) {
      alcance = 'PROPIO_DONANTE';
    } else {
      throw new ForbiddenException(
        'El rol del usuario no está autorizado para consultar reportes de trazabilidad',
      );
    }

    return this.repositorio.consultarTrazabilidad({
      periodo,
      usuarioId,
      alcance,
    });
  }
}
