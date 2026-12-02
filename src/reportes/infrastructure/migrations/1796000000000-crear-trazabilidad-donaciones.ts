import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearTrazabilidadDonaciones1796000000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE IF NOT EXISTS movimientos_consumo_inventario (
        id varchar(36) PRIMARY KEY,
        loteId varchar(36) NOT NULL,
        nombreInsumo varchar(150) NOT NULL,
        categoria varchar(80) NOT NULL,
        cantidad decimal(12,3) NOT NULL,
        unidadMedida enum('KG', 'G', 'L', 'ML', 'UNIDAD') NOT NULL DEFAULT 'UNIDAD',
        motivo varchar(255) NULL,
        registradoPorId varchar(100) NULL,
        fechaConsumo datetime NOT NULL,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        INDEX ix_mov_consumo_lote (loteId),
        INDEX ix_mov_consumo_fecha (fechaConsumo)
      ) ENGINE=InnoDB
    `);

    const tieneTablas =
      (await runner.hasTable('donaciones')) &&
      (await runner.hasTable('items_donacion')) &&
      (await runner.hasTable('descartes'));

    if (tieneTablas) {
      await runner.query(`
        CREATE OR REPLACE VIEW reporte_trazabilidad AS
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
      `);
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP VIEW IF EXISTS reporte_trazabilidad');

    const movimientos: unknown[] = await runner.query(
      'SELECT 1 FROM movimientos_consumo_inventario LIMIT 1',
    );
    if (movimientos.length > 0) {
      throw new Error(
        'Existen movimientos de consumo registrados; no se puede eliminar movimientos_consumo_inventario',
      );
    }
    await runner.query('DROP TABLE IF EXISTS movimientos_consumo_inventario');
  }
}
