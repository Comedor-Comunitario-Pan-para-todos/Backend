import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { ChecklistInduccion } from './entities/checklist-induccion.entity.js';
import { ProgresoInduccion } from './entities/progreso-induccion.entity.js';
import { InduccionController } from './induccion.controller.js';
import { ConsultarInduccionUseCase } from './application/use-cases/consultar-induccion.use-case.js';
import { ActualizarProgresoInduccionUseCase } from './application/use-cases/actualizar-progreso-induccion.use-case.js';
import { INDUCCION_REPOSITORY_PORT } from './domain/ports/induccion-repository.port.js';
import { InduccionTypeOrmAdapter } from './infrastructure/adapters/out/persistence/induccion-typeorm.adapter.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChecklistInduccion, ProgresoInduccion]),
    AuthModule,
  ],
  controllers: [InduccionController],
  providers: [
    ConsultarInduccionUseCase,
    ActualizarProgresoInduccionUseCase,
    {
      provide: INDUCCION_REPOSITORY_PORT,
      useClass: InduccionTypeOrmAdapter,
    },
  ],
  exports: [
    ConsultarInduccionUseCase,
    ActualizarProgresoInduccionUseCase,
    INDUCCION_REPOSITORY_PORT,
    TypeOrmModule,
  ],
})
export class InduccionModule {}
