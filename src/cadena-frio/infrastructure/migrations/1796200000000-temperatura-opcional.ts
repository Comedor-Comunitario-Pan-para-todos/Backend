import type { MigrationInterface, QueryRunner } from 'typeorm';

export class TemperaturaOpcional1796200000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(
      'ALTER TABLE incidentes_cadena_frio MODIFY COLUMN temperaturaObservada double NULL',
    );
  }

  async down(runner: QueryRunner): Promise<void> {
    const incidentes: unknown[] = await runner.query(
      'SELECT 1 FROM incidentes_cadena_frio WHERE temperaturaObservada IS NULL LIMIT 1',
    );
    if (incidentes.length) {
      throw new Error(
        'Hay incidentes sin medición. Revertir requiere resolver esos registros.',
      );
    }
    await runner.query(
      'ALTER TABLE incidentes_cadena_frio MODIFY COLUMN temperaturaObservada double NOT NULL',
    );
  }
}
