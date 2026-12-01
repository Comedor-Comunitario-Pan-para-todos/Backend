import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearNotificacionesCaducidad1795900000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE IF NOT EXISTS notificaciones_caducidad (
        id varchar(36) PRIMARY KEY,
        loteId varchar(36) NOT NULL,
        codigoLote varchar(60) NOT NULL,
        nombreInsumo varchar(150) NOT NULL,
        tipo enum('PROXIMO_A_VENCER', 'LOTE_BLOQUEADO') NOT NULL,
        mensaje text NOT NULL,
        fechaVencimiento datetime NOT NULL,
        diasRestantes int NOT NULL,
        rolDestino varchar(40) NOT NULL DEFAULT 'COORDINADORA',
        leida boolean NOT NULL DEFAULT false,
        leidaPorId varchar(100) NULL,
        leidaEn datetime NULL,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX ux_notif_lote_tipo (loteId, tipo),
        INDEX ix_notif_lote (loteId),
        INDEX ix_notif_leida (leida)
      ) ENGINE=InnoDB
    `);

    if (await runner.hasTable('lotes_inventario')) {
      await runner.query(`
        ALTER TABLE lotes_inventario
        MODIFY COLUMN estado enum('DISPONIBLE', 'AGOTADO', 'VENCIDO', 'BLOQUEADO', 'DESCARTADO') NOT NULL DEFAULT 'DISPONIBLE'
      `);
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE IF EXISTS notificaciones_caducidad');

    if (await runner.hasTable('lotes_inventario')) {
      const bloqueados: unknown[] = await runner.query(
        "SELECT 1 FROM lotes_inventario WHERE estado = 'BLOQUEADO' LIMIT 1",
      );
      if (bloqueados.length > 0) {
        throw new Error(
          'Existen lotes en estado BLOQUEADO; revierta o descarte dichos lotes antes de revertir la migración',
        );
      }
      await runner.query(`
        ALTER TABLE lotes_inventario
        MODIFY COLUMN estado enum('DISPONIBLE', 'AGOTADO', 'VENCIDO', 'DESCARTADO') NOT NULL DEFAULT 'DISPONIBLE'
      `);
    }
  }
}
