import { randomUUID } from 'node:crypto';
import type { MigrationInterface, QueryRunner } from 'typeorm';
import { TableColumn } from 'typeorm';
import {
  normalizarClaveBarrio,
  normalizarNombreBarrio,
} from '../../domain/barrio.util.js';

export class CrearBarrios1796250000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    if (!(await runner.hasTable('barrios'))) {
      await runner.query(`
        CREATE TABLE barrios (
          id varchar(36) NOT NULL,
          nombre varchar(100) NOT NULL,
          clave varchar(120) NOT NULL,
          createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
          updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
          PRIMARY KEY (id),
          UNIQUE INDEX IDX_barrios_clave (clave)
        ) ENGINE=InnoDB
      `);
    }

    if (!(await runner.hasTable('beneficiarios'))) {
      return;
    }

    if (!(await runner.hasColumn('beneficiarios', 'barrioId'))) {
      await runner.addColumn(
        'beneficiarios',
        new TableColumn({
          name: 'barrioId',
          type: 'varchar',
          length: '36',
          isNullable: true,
        }),
      );
      await runner.query(
        'CREATE INDEX idx_beneficiarios_barrio_id ON beneficiarios (barrioId)',
      );
    }

    const fks: Array<{ CONSTRAINT_NAME: string }> = await runner.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'beneficiarios'
        AND COLUMN_NAME = 'barrioId'
        AND REFERENCED_TABLE_NAME = 'barrios'
    `);
    if (fks.length === 0) {
      await runner.query(`
        ALTER TABLE beneficiarios
        ADD CONSTRAINT FK_beneficiarios_barrio
        FOREIGN KEY (barrioId) REFERENCES barrios(id)
        ON DELETE SET NULL
      `);
    }

    const registros: Array<{ id: string; barrio: string | null }> =
      await runner.query(
        "SELECT id, barrio FROM beneficiarios WHERE barrio IS NOT NULL AND TRIM(barrio) <> ''",
      );

    const catalogoPorClave = new Map<string, { id: string; nombre: string }>();
    const existentes: Array<{ id: string; nombre: string; clave: string }> =
      await runner.query('SELECT id, nombre, clave FROM barrios');
    for (const fila of existentes) {
      catalogoPorClave.set(fila.clave, { id: fila.id, nombre: fila.nombre });
    }

    for (const registro of registros) {
      if (!registro.barrio) continue;
      const nombreLimpio = normalizarNombreBarrio(registro.barrio);
      const clave = normalizarClaveBarrio(nombreLimpio);
      if (!nombreLimpio || !clave) continue;

      let barrio = catalogoPorClave.get(clave);
      if (!barrio) {
        const nuevoId = randomUUID();
        await runner.query(
          'INSERT INTO barrios (id, nombre, clave) VALUES (?, ?, ?)',
          [nuevoId, nombreLimpio, clave],
        );
        barrio = { id: nuevoId, nombre: nombreLimpio };
        catalogoPorClave.set(clave, barrio);
      }

      await runner.query(
        'UPDATE beneficiarios SET barrioId = ?, barrio = ? WHERE id = ?',
        [barrio.id, barrio.nombre, registro.id],
      );
    }
  }

  async down(runner: QueryRunner): Promise<void> {
    if (await runner.hasTable('beneficiarios')) {
      const fks: Array<{ CONSTRAINT_NAME: string }> = await runner.query(`
        SELECT CONSTRAINT_NAME
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'beneficiarios'
          AND COLUMN_NAME = 'barrioId'
          AND REFERENCED_TABLE_NAME = 'barrios'
      `);
      for (const fk of fks) {
        await runner.query(
          `ALTER TABLE beneficiarios DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``,
        );
      }
      if (await runner.hasColumn('beneficiarios', 'barrioId')) {
        await runner.dropColumn('beneficiarios', 'barrioId');
      }
    }

    if (await runner.hasTable('barrios')) {
      await runner.query('DROP TABLE barrios');
    }
  }
}
