import { ViewColumn, ViewEntity } from 'typeorm';

export const REPORTE_TRAZABILIDAD_SQL = `
    SELECT
      periodo,
      unidadMedida,
      SUM(recibido) AS recibido,
      SUM(usado) AS usado,
      SUM(descartado) AS descartado
    FROM (
      SELECT
        DATE_FORMAT(CONVERT_TZ(d.fechaRecepcion, '+00:00', '-05:00'), '%Y-%m') AS periodo,
        i.unidadMedida AS unidadMedida,
        SUM(i.cantidadRecibida) AS recibido,
        0 AS usado,
        0 AS descartado
      FROM items_donacion i
      INNER JOIN donaciones d ON d.id = i.donacionId
      GROUP BY periodo, i.unidadMedida

      UNION ALL

      SELECT
        DATE_FORMAT(CONVERT_TZ(m.fechaConsumo, '+00:00', '-05:00'), '%Y-%m') AS periodo,
        m.unidadMedida AS unidadMedida,
        0 AS recibido,
        SUM(m.cantidad) AS usado,
        0 AS descartado
      FROM movimientos_consumo_inventario m
      GROUP BY periodo, m.unidadMedida

      UNION ALL

      SELECT
        DATE_FORMAT(CONVERT_TZ(des.fecha, '+00:00', '-05:00'), '%Y-%m') AS periodo,
        CASE UPPER(TRIM(des.unidadMedida))
          WHEN 'KG' THEN 'KG'
          WHEN 'G' THEN 'G'
          WHEN 'L' THEN 'L'
          WHEN 'ML' THEN 'ML'
          WHEN 'UNIDAD' THEN 'UNIDAD'
          WHEN 'UNIDADES' THEN 'UNIDAD'
          ELSE 'UNIDAD'
        END AS unidadMedida,
        0 AS recibido,
        0 AS usado,
        SUM(des.cantidad) AS descartado
      FROM descartes des
      GROUP BY periodo, unidadMedida
    ) consolidado
    GROUP BY periodo, unidadMedida
  `;

@ViewEntity({
  name: 'reporte_trazabilidad',
  synchronize: false,
  expression: REPORTE_TRAZABILIDAD_SQL,
})
export class ReporteTrazabilidadView {
  @ViewColumn() periodo: string;
  @ViewColumn() unidadMedida: string;
  @ViewColumn() recibido: number | string;
  @ViewColumn() usado: number | string;
  @ViewColumn() descartado: number | string;
}
