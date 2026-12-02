import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearVoluntariado1796150000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS convocatorias_turnos (
        id varchar(36) PRIMARY KEY,
        fecha date NOT NULL,
        franjaHoraria enum('MANANA_PREPARACION', 'MEDIODIA_SERVICIO', 'TARDE_CIERRE_LAVADO') NOT NULL,
        horaInicio varchar(5) NOT NULL DEFAULT '08:00',
        horaFin varchar(5) NOT NULL DEFAULT '12:00',
        cuposTotales int NOT NULL,
        cuposAsignados int NOT NULL DEFAULT 0,
        estado enum('ABIERTA', 'COMPLETA', 'CERRADA', 'CANCELADA') NOT NULL DEFAULT 'ABIERTA',
        creadoPorUsuarioId varchar(36) NOT NULL,
        creadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        actualizadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX UQ_convocatoria_fecha_franja (fecha, franjaHoraria),
        INDEX IX_convocatoria_fecha (fecha)
      ) ENGINE=InnoDB
    `);

    // Respaldo para bases de datos existentes creadas previamente por synchronize
    const tableConv = await queryRunner.getTable('convocatorias_turnos');
    if (tableConv) {
      if (!tableConv.findColumnByName('horaInicio')) {
        await queryRunner.query(`
          ALTER TABLE convocatorias_turnos
          ADD COLUMN horaInicio varchar(5) NOT NULL DEFAULT '08:00' AFTER franjaHoraria
        `);
        await queryRunner.query(`
          UPDATE convocatorias_turnos SET horaInicio = CASE franjaHoraria
            WHEN 'MANANA_PREPARACION' THEN '08:00'
            WHEN 'MEDIODIA_SERVICIO' THEN '11:00'
            WHEN 'TARDE_CIERRE_LAVADO' THEN '14:00'
            ELSE '08:00'
          END
        `);
      }
      if (!tableConv.findColumnByName('horaFin')) {
        await queryRunner.query(`
          ALTER TABLE convocatorias_turnos
          ADD COLUMN horaFin varchar(5) NOT NULL DEFAULT '12:00' AFTER horaInicio
        `);
        await queryRunner.query(`
          UPDATE convocatorias_turnos SET horaFin = CASE franjaHoraria
            WHEN 'MANANA_PREPARACION' THEN '11:00'
            WHEN 'MEDIODIA_SERVICIO' THEN '14:00'
            WHEN 'TARDE_CIERRE_LAVADO' THEN '17:00'
            ELSE '12:00'
          END
        `);
      }
    }

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS disponibilidades_voluntarios (
        id varchar(36) PRIMARY KEY,
        convocatoriaId varchar(36) NOT NULL,
        voluntarioUsuarioId varchar(36) NOT NULL,
        estado enum('POSTULADO', 'SELECCIONADO', 'CANCELADO') NOT NULL DEFAULT 'POSTULADO',
        observaciones varchar(255) NULL,
        fechaRegistro datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        actualizadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX UQ_disponibilidad_conv_vol (convocatoriaId, voluntarioUsuarioId),
        INDEX IX_disp_convocatoria (convocatoriaId),
        INDEX IX_disp_voluntario (voluntarioUsuarioId),
        CONSTRAINT fk_disp_convocatoria FOREIGN KEY (convocatoriaId)
          REFERENCES convocatorias_turnos (id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS asignaciones_tareas (
        id varchar(36) PRIMARY KEY,
        disponibilidadId varchar(36) NOT NULL,
        estacionTrabajo enum('CONTROL_REJA', 'COCINA_PESAJE', 'SERVIR_SALON', 'LAVADO_MENAJE') NOT NULL,
        asistenciaConfirmada boolean NOT NULL DEFAULT false,
        checklistInduccionCompletado boolean NOT NULL DEFAULT false,
        notasDesempeno varchar(255) NULL,
        creadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        actualizadoEn datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        UNIQUE INDEX UQ_asig_disponibilidad (disponibilidadId),
        CONSTRAINT fk_asig_disponibilidad FOREIGN KEY (disponibilidadId)
          REFERENCES disponibilidades_voluntarios (id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS asignaciones_tareas');
    await queryRunner.query('DROP TABLE IF EXISTS disponibilidades_voluntarios');
    await queryRunner.query('DROP TABLE IF EXISTS convocatorias_turnos');
  }
}
