import type { MigrationInterface, QueryRunner } from 'typeorm';
import { DEFAULT_MODULOS_INDUCCION } from '../../domain/seeds/induccion-default.seed.js';

export class CrearInduccion1796050000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS checklists_induccion (
        id varchar(64) PRIMARY KEY,
        orden int NOT NULL,
        titulo varchar(150) NOT NULL,
        minutosLectura int NOT NULL,
        puntos json NOT NULL,
        activo boolean NOT NULL DEFAULT true,
        creadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        actualizadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        INDEX ix_checklist_induccion_orden (orden)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS progresos_induccion (
        id varchar(36) PRIMARY KEY,
        voluntarioUsuarioId varchar(36) NOT NULL,
        moduloId varchar(64) NOT NULL,
        leido boolean NOT NULL DEFAULT true,
        leidoEn datetime NULL,
        creadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        actualizadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX ux_progreso_usuario_modulo (voluntarioUsuarioId, moduloId),
        INDEX ix_progreso_usuario (voluntarioUsuarioId)
      ) ENGINE=InnoDB
    `);

    for (const modulo of DEFAULT_MODULOS_INDUCCION) {
      await queryRunner.query(
        `INSERT IGNORE INTO checklists_induccion (id, orden, titulo, minutosLectura, puntos, activo) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          modulo.id,
          modulo.orden,
          modulo.titulo,
          modulo.minutosLectura,
          JSON.stringify(modulo.puntos),
          true,
        ],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS progresos_induccion');
    await queryRunner.query('DROP TABLE IF EXISTS checklists_induccion');
  }
}
