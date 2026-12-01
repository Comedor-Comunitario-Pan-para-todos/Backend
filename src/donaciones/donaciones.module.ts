import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventarioModule } from '../inventario/inventario.module.js';
import { DonacionesUseCase } from './application/use-cases/donaciones.use-case.js';
import { OfertasDonacionUseCase } from './application/use-cases/ofertas-donacion.use-case.js';
import { DONACION_REPOSITORY_PORT } from './domain/ports/donacion-repository.port.js';
import { DonacionesController } from './donaciones.controller.js';
import { DonacionTypeOrmAdapter } from './infrastructure/adapters/out/persistence/donacion-typeorm.adapter.js';
import {
  DonacionEntity,
  ItemDonacionEntity,
} from './infrastructure/adapters/out/persistence/donacion.entity.js';
import { OfertaDonacionEntity } from './infrastructure/adapters/out/persistence/oferta-donacion.entity.js';
import { OfertasDonacionController } from './ofertas-donacion.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OfertaDonacionEntity,
      DonacionEntity,
      ItemDonacionEntity,
    ]),
    InventarioModule,
  ],
  controllers: [OfertasDonacionController, DonacionesController],
  providers: [
    OfertasDonacionUseCase,
    DonacionesUseCase,
    {
      provide: DONACION_REPOSITORY_PORT,
      useClass: DonacionTypeOrmAdapter,
    },
  ],
  exports: [
    OfertasDonacionUseCase,
    DonacionesUseCase,
    DONACION_REPOSITORY_PORT,
  ],
})
export class DonacionesModule {}
