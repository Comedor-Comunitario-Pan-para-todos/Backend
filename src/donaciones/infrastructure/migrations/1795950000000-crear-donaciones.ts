import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearDonaciones1795950000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE IF NOT EXISTS ofertas_donacion (
        id varchar(36) PRIMARY KEY,
        codigoOferta varchar(40) NOT NULL,
        donanteId varchar(36) NULL,
        nombreDonante varchar(150) NOT NULL,
        tipoDonante varchar(50) NOT NULL DEFAULT 'COMUNITARIO',
        contactoDonante varchar(120) NULL,
        estado enum('PENDIENTE', 'ACEPTADA', 'RECHAZADA') NOT NULL DEFAULT 'PENDIENTE',
        items json NOT NULL,
        notificacionCoordinadora text NOT NULL,
        confirmacionDonante text NULL,
        motivoRechazo text NULL,
        capacidadVerificada boolean NOT NULL DEFAULT false,
        revisadaPorId varchar(36) NULL,
        revisadaEn datetime NULL,
        observaciones text NULL,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX ux_ofertas_codigo (codigoOferta),
        INDEX ix_ofertas_donante (donanteId),
        INDEX ix_ofertas_estado (estado)
      ) ENGINE=InnoDB
    `);

    await runner.query(`
      CREATE TABLE IF NOT EXISTS donaciones (
        id varchar(36) PRIMARY KEY,
        codigoDonacion varchar(40) NOT NULL,
        ofertaId varchar(36) NULL,
        donanteId varchar(36) NULL,
        nombreDonante varchar(150) NOT NULL,
        tipoDonante varchar(50) NOT NULL DEFAULT 'COMUNITARIO',
        pesoTotalKg decimal(12,3) NOT NULL,
        tipoPeso enum('ESTIMADO', 'MEDIDO') NOT NULL DEFAULT 'ESTIMADO',
        registradaPorId varchar(36) NOT NULL,
        fechaRecepcion datetime NOT NULL,
        observaciones text NULL,
        createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updatedAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX ux_donaciones_codigo (codigoDonacion),
        UNIQUE INDEX ux_donaciones_oferta (ofertaId),
        INDEX ix_donaciones_donante (donanteId),
        INDEX ix_donaciones_fecha (fechaRecepcion),
        CONSTRAINT fk_donacion_oferta FOREIGN KEY (ofertaId) REFERENCES ofertas_donacion(id) ON DELETE SET NULL
      ) ENGINE=InnoDB
    `);

    await runner.query(`
      CREATE TABLE IF NOT EXISTS items_donacion (
        id varchar(36) PRIMARY KEY,
        donacionId varchar(36) NOT NULL,
        nombreInsumo varchar(150) NOT NULL,
        categoria varchar(80) NOT NULL,
        cantidadRecibida decimal(12,3) NOT NULL,
        unidadMedida enum('KG', 'G', 'L', 'ML', 'UNIDAD') NOT NULL DEFAULT 'KG',
        pesoKg decimal(12,3) NOT NULL,
        tipoPeso enum('ESTIMADO', 'MEDIDO') NOT NULL DEFAULT 'ESTIMADO',
        INDEX ix_items_donacion (donacionId),
        CONSTRAINT fk_item_donacion FOREIGN KEY (donacionId) REFERENCES donaciones(id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);
  }

  async down(runner: QueryRunner): Promise<void> {
    const donaciones: unknown[] = await runner.query('SELECT 1 FROM donaciones LIMIT 1');
    if (donaciones.length > 0) {
      throw new Error('Existen donaciones registradas; no se pueden eliminar las tablas en reversión');
    }
    await runner.query('DROP TABLE IF EXISTS items_donacion');
    await runner.query('DROP TABLE IF EXISTS donaciones');
    await runner.query('DROP TABLE IF EXISTS ofertas_donacion');
  }
}
