import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearRecibosDonacion1795980000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE IF NOT EXISTS recibos_donacion (
        id varchar(36) PRIMARY KEY,
        codigoRecibo varchar(40) NOT NULL,
        donacionId varchar(36) NOT NULL,
        codigoDonacion varchar(40) NOT NULL,
        donanteId varchar(36) NULL,
        nombreDonante varchar(150) NOT NULL,
        tipoDonante varchar(50) NOT NULL DEFAULT 'COMUNITARIO',
        pesoTotalKg decimal(12,3) NOT NULL,
        tipoPeso enum('ESTIMADO', 'MEDIDO') NOT NULL DEFAULT 'ESTIMADO',
        fechaRecepcion datetime NOT NULL,
        items json NOT NULL,
        advertencias json NOT NULL,
        tieneDatosIncompletos boolean NOT NULL DEFAULT false,
        emitidoPorId varchar(36) NOT NULL,
        fechaEmision datetime NOT NULL,
        observaciones text NULL,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX ux_recibo_codigo (codigoRecibo),
        UNIQUE INDEX ux_recibo_donacion (donacionId),
        INDEX ix_recibo_donante (donanteId),
        CONSTRAINT fk_recibo_donacion FOREIGN KEY (donacionId) REFERENCES donaciones(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    const recibos: unknown[] = await runner.query('SELECT 1 FROM recibos_donacion LIMIT 1');
    if (recibos.length > 0) {
      throw new Error('Existen recibos emitidos; no se puede eliminar la tabla recibos_donacion');
    }
    await runner.query('DROP TABLE IF EXISTS recibos_donacion');
  }
}
