import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AuditarResponsabilidadExportacion1796100000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(
      'ALTER TABLE log_exportaciones_beneficiarios ADD COLUMN responsabilidadAceptada boolean NULL',
    );
  }

  async down(runner: QueryRunner): Promise<void> {
    const logs: unknown[] = await runner.query(
      'SELECT 1 FROM log_exportaciones_beneficiarios WHERE responsabilidadAceptada IS NOT NULL LIMIT 1',
    );
    if (logs.length) {
      throw new Error('La reversión eliminaría constancias de aceptación');
    }
    await runner.query(
      'ALTER TABLE log_exportaciones_beneficiarios DROP COLUMN responsabilidadAceptada',
    );
  }
}
