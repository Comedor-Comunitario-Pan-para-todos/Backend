import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { Rol } from './usuarios/entities/rol.entity.js';
import { Usuario } from './usuarios/entities/usuario.entity.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { BeneficiariosModule } from './beneficiarios/beneficiarios.module.js';
import { Beneficiario } from './beneficiarios/entities/beneficiario.entity.js';
import { Barrio } from './beneficiarios/entities/barrio.entity.js';
import { AuditarBorradoRetencion1796300000000 } from './retencion/infrastructure/migrations/1796300000000-auditar-borrado-retencion.js';
import { CrearBarrios1796250000000 } from './beneficiarios/infrastructure/migrations/1796250000000-crear-barrios.js';
import { CadenaFrioModule } from './cadena-frio/cadena-frio.module.js';
import {
  accesoCatalogoSchema,
  equipoRefrigeracionSchema,
  incidenteCadenaFrioSchema,
} from './cadena-frio/infrastructure/adapters/out/persistence/cadena-frio.schemas.js';
import { TemperaturaOpcional1796200000000 } from './cadena-frio/infrastructure/migrations/1796200000000-temperatura-opcional.js';
import { CrearCadenaFrio1795305600000 } from './cadena-frio/infrastructure/migrations/1795305600000-crear-cadena-frio.js';
import { TurnosModule } from './turnos/turnos.module.js';
import { TurnoAtencion } from './turnos/entities/turno-atencion.entity.js';
import { DescartesModule } from './descartes/descartes.module.js';
import { Descarte } from './descartes/infrastructure/adapters/out/persistence/descarte.entity.js';
import { ActasDescartesModule } from './actas-descarte/actas-descarte.module.js';
import { ActaDescarte } from './actas-descarte/infrastructure/adapters/out/persistence/acta-descarte.entity.js';
import { ExcepcionesEntregaModule } from './excepciones-entrega/excepciones-entrega.module.js';
import { ExcepcionEntrega } from './excepciones-entrega/entities/excepcion-entrega.entity.js';
import { VoluntariadoModule } from './voluntariado/voluntariado.module.js';
import { ConvocatoriaTurno } from './voluntariado/entities/convocatoria-turno.entity.js';
import { DisponibilidadVoluntario } from './voluntariado/entities/disponibilidad-voluntario.entity.js';
import { AsignacionTarea } from './voluntariado/entities/asignacion-tarea.entity.js';
import { CrearVoluntariado1796150000000 } from './voluntariado/infrastructure/migrations/1796150000000-crear-voluntariado.js';
import { InventarioModule } from './inventario/inventario.module.js';
import { LoteInventarioEntity } from './inventario/infrastructure/adapters/out/persistence/lote-inventario.entity.js';
import { MovimientoConsumoEntity } from './inventario/infrastructure/adapters/out/persistence/movimiento-consumo.entity.js';
import { AlertasCaducidadModule } from './alertas-caducidad/alertas-caducidad.module.js';
import { NotificacionCaducidadEntity } from './alertas-caducidad/infrastructure/adapters/out/persistence/notificacion-caducidad.entity.js';
import { CrearNotificacionesCaducidad1795900000000 } from './alertas-caducidad/infrastructure/migrations/1795900000000-crear-notificaciones-caducidad.js';
import { DonacionesModule } from './donaciones/donaciones.module.js';
import { OfertaDonacionEntity } from './donaciones/infrastructure/adapters/out/persistence/oferta-donacion.entity.js';
import {
  DonacionEntity,
  ItemDonacionEntity,
} from './donaciones/infrastructure/adapters/out/persistence/donacion.entity.js';
import { ReciboDonacionEntity } from './donaciones/infrastructure/adapters/out/persistence/recibo-donacion.entity.js';
import { CrearDonaciones1795950000000 } from './donaciones/infrastructure/migrations/1795950000000-crear-donaciones.js';
import { CrearRecibosDonacion1795980000000 } from './donaciones/infrastructure/migrations/1795980000000-crear-recibos-donacion.js';

import { ConsentimientosModule } from './consentimientos/consentimientos.module.js';
import { consentimientoBeneficiarioSchema } from './consentimientos/infrastructure/consentimiento.schema.js';
import { CrearConsentimientos1795368000000 } from './consentimientos/infrastructure/migrations/1795368000000-crear-consentimientos.js';

import { GestionarConsentimientoImagen1795454400000 } from './consentimientos/infrastructure/migrations/1795454400000-gestionar-consentimiento-imagen.js';

import { autorizacionTutorSchema } from './consentimientos/infrastructure/autorizacion-tutor.schema.js';
import { CrearAutorizacionesTutor1795540800000 } from './consentimientos/infrastructure/migrations/1795540800000-crear-autorizaciones-tutor.js';

import { ExportacionesModule } from './exportaciones/exportaciones.module.js';
import { logExportacionSchema } from './exportaciones/infrastructure/log-exportacion.schema.js';
import { AuditarResponsabilidadExportacion1796100000000 } from './exportaciones/infrastructure/migrations/1796100000000-auditar-responsabilidad-exportacion.js';
import { CrearLogExportaciones1795713600000 } from './exportaciones/infrastructure/migrations/1795713600000-crear-log-exportaciones.js';
import { ReportesModule } from './reportes/reportes.module.js';
import { AsistenciaDiariaView } from './reportes/infrastructure/asistencia-diaria.view.js';
import { ReporteTrazabilidadView } from './reportes/infrastructure/reporte-trazabilidad.view.js';
import { consultaReporteSchema } from './reportes/infrastructure/consulta-reporte.schema.js';
import { CrearConsultasReportes1795800000000 } from './reportes/infrastructure/migrations/1795800000000-crear-consultas-reportes.js';
import { CrearTrazabilidadDonaciones1796000000000 } from './reportes/infrastructure/migrations/1796000000000-crear-trazabilidad-donaciones.js';
import { RetencionModule } from './retencion/retencion.module.js';
import {
  politicaRetencionSchema,
  bitacoraRetencionSchema,
} from './retencion/infrastructure/retencion.schemas.js';
import { CrearRetencion1795627200000 } from './retencion/infrastructure/migrations/1795627200000-crear-retencion.js';
import { InduccionModule } from './induccion/induccion.module.js';
import { ChecklistInduccion } from './induccion/entities/checklist-induccion.entity.js';
import { ProgresoInduccion } from './induccion/entities/progreso-induccion.entity.js';
import { CrearInduccion1796050000000 } from './induccion/infrastructure/migrations/1796050000000-crear-induccion.js';

@Module({
  imports: [
    // 1. Carga las variables de entorno de .env globalmente
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // 2. Conexión asíncrona a MySQL con TypeORM
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 3306),
        username: configService.get<string>('DB_USER', 'root'),
        password: configService.get<string>('DB_PASSWORD', ''),
        database: configService.get<string>(
          'DB_NAME',
          'comedor_pan_para_todos',
        ),
        entities: [
          Usuario,
          Rol,
          Barrio,
          Beneficiario,
          TurnoAtencion,
          Descarte,
          ActaDescarte,
          ExcepcionEntrega,
          ConvocatoriaTurno,
          DisponibilidadVoluntario,
          AsignacionTarea,
          LoteInventarioEntity,
          MovimientoConsumoEntity,
          NotificacionCaducidadEntity,
          OfertaDonacionEntity,
          DonacionEntity,
          ItemDonacionEntity,
          ReciboDonacionEntity,
          equipoRefrigeracionSchema,
          incidenteCadenaFrioSchema,
          accesoCatalogoSchema,
          consentimientoBeneficiarioSchema,
          autorizacionTutorSchema,
          logExportacionSchema,
          AsistenciaDiariaView,
          ReporteTrazabilidadView,
          consultaReporteSchema,
          politicaRetencionSchema,
          bitacoraRetencionSchema,
          ChecklistInduccion,
          ProgresoInduccion,
        ],
        migrations: [
          CrearCadenaFrio1795305600000,
          CrearConsentimientos1795368000000,
          GestionarConsentimientoImagen1795454400000,
          CrearAutorizacionesTutor1795540800000,
          CrearRetencion1795627200000,
          CrearLogExportaciones1795713600000,
          CrearConsultasReportes1795800000000,
          CrearNotificacionesCaducidad1795900000000,
          CrearDonaciones1795950000000,
          CrearRecibosDonacion1795980000000,
          CrearTrazabilidadDonaciones1796000000000,
          CrearInduccion1796050000000,
          AuditarResponsabilidadExportacion1796100000000,
          CrearVoluntariado1796150000000,
          TemperaturaOpcional1796200000000,
          CrearBarrios1796250000000,
          AuditarBorradoRetencion1796300000000,
        ],
        migrationsRun: true,
        synchronize: true, // Sincroniza las entidades automáticamente creando las tablas en MySQL
      }),
    }),

    AuthModule,

    UsuariosModule,

    BeneficiariosModule,
    TurnosModule,
    CadenaFrioModule,
    ConsentimientosModule,
    DescartesModule,
    ActasDescartesModule,
    ExcepcionesEntregaModule,
    VoluntariadoModule,
    ExportacionesModule,
    ReportesModule,
    RetencionModule,
    InventarioModule,
    AlertasCaducidadModule,
    DonacionesModule,
    InduccionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
