import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventarioModule } from '../inventario/inventario.module.js';
import { AlertasCaducidadController } from './alertas-caducidad.controller.js';
import { EvaluacionCaducidadJob } from './application/jobs/evaluacion-caducidad.job.js';
import { ConsultarNotificacionesUseCase } from './application/use-cases/consultar-notificaciones.use-case.js';
import { EvaluarCaducidadLotesUseCase } from './application/use-cases/evaluar-caducidad-lotes.use-case.js';
import { NOTIFICACION_CADUCIDAD_REPOSITORY_PORT } from './domain/ports/notificacion-caducidad-repository.port.js';
import { NotificacionCaducidadTypeOrmAdapter } from './infrastructure/adapters/out/persistence/notificacion-caducidad-typeorm.adapter.js';
import { NotificacionCaducidadEntity } from './infrastructure/adapters/out/persistence/notificacion-caducidad.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([NotificacionCaducidadEntity]), InventarioModule],
  controllers: [AlertasCaducidadController],
  providers: [
    EvaluarCaducidadLotesUseCase,
    ConsultarNotificacionesUseCase,
    EvaluacionCaducidadJob,
    {
      provide: NOTIFICACION_CADUCIDAD_REPOSITORY_PORT,
      useClass: NotificacionCaducidadTypeOrmAdapter,
    },
  ],
  exports: [
    EvaluarCaducidadLotesUseCase,
    ConsultarNotificacionesUseCase,
    NOTIFICACION_CADUCIDAD_REPOSITORY_PORT,
  ],
})
export class AlertasCaducidadModule {}
