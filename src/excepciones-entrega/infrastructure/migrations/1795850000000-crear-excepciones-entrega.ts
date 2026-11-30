import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearExcepcionesEntrega1795850000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS excepciones_entrega (
        id varchar(36) PRIMARY KEY,
        turnoId varchar(36) NOT NULL UNIQUE,
        autorizadoPorUsuarioId varchar(36) NOT NULL,
        tipoExcepcion enum('RACION_EXTRA', 'MERCADO_LLEVAR', 'DIETA_ESPECIAL') NOT NULL,
        justificacion varchar(255) NOT NULL,
        cantidadRaciones int NOT NULL DEFAULT 1,
        fecha_hora timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        CONSTRAINT fk_excepcion_turno FOREIGN KEY (turnoId)
          REFERENCES turnos_atencion (id) ON DELETE RESTRICT,
        CONSTRAINT fk_excepcion_autorizador FOREIGN KEY (autorizadoPorUsuarioId)
          REFERENCES usuarios (id) ON DELETE RESTRICT
      ) ENGINE=InnoDB
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS excepciones_entrega');
  }
}
