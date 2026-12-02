import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AuditarBorradoRetencion1796300000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      ALTER TABLE bitacora_retencion
      ADD COLUMN fichasEliminadas int NULL,
      ADD COLUMN fichasDepuradas int NULL
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    const eventos: unknown[] = await runner.query(`
      SELECT 1 FROM bitacora_retencion
      WHERE fichasEliminadas > 0 OR fichasDepuradas > 0 LIMIT 1
    `);
    if (eventos.length) {
      throw new Error(
        'La reversión eliminaría evidencia de borrados por retención',
      );
    }
    await runner.query(`
      ALTER TABLE bitacora_retencion
      DROP COLUMN fichasEliminadas,
      DROP COLUMN fichasDepuradas
    `);
  }
}
