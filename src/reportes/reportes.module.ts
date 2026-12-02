import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ReporteGestionService } from './application/reporte-gestion.service.js';
import { ReporteTrazabilidadService } from './application/reporte-trazabilidad.service.js';
import { REPORTE_GESTION_REPOSITORIO } from './domain/reporte-gestion.js';
import { REPORTE_TRAZABILIDAD_REPOSITORIO } from './domain/reporte-trazabilidad.js';
import { ReporteGestionTypeOrmAdapter } from './infrastructure/reporte-gestion-typeorm.adapter.js';
import { ReporteTrazabilidadTypeOrmAdapter } from './infrastructure/reporte-trazabilidad-typeorm.adapter.js';
import { ReportesController } from './reportes.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [ReportesController],
  providers: [
    ReporteGestionService,
    ReporteTrazabilidadService,
    {
      provide: REPORTE_GESTION_REPOSITORIO,
      useClass: ReporteGestionTypeOrmAdapter,
    },
    {
      provide: REPORTE_TRAZABILIDAD_REPOSITORIO,
      useClass: ReporteTrazabilidadTypeOrmAdapter,
    },
  ],
})
export class ReportesModule {}
