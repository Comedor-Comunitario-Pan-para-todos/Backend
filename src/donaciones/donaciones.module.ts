import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventarioModule } from '../inventario/inventario.module.js';
import { DonacionesUseCase } from './application/use-cases/donaciones.use-case.js';
import { OfertasDonacionUseCase } from './application/use-cases/ofertas-donacion.use-case.js';
import { ReciboDonacionUseCase } from './application/use-cases/recibo-donacion.use-case.js';
import {
  DONACION_REPOSITORY_PORT,
  RECIBO_PDF_GENERATOR_PORT,
} from './domain/ports/donacion-repository.port.js';
import { DonacionesController } from './donaciones.controller.js';
import { ReciboPdfGeneratorAdapter } from './infrastructure/adapters/out/pdf/recibo-pdf-generator.adapter.js';
import { DonacionTypeOrmAdapter } from './infrastructure/adapters/out/persistence/donacion-typeorm.adapter.js';
import {
  DonacionEntity,
  ItemDonacionEntity,
} from './infrastructure/adapters/out/persistence/donacion.entity.js';
import { OfertaDonacionEntity } from './infrastructure/adapters/out/persistence/oferta-donacion.entity.js';
import { ReciboDonacionEntity } from './infrastructure/adapters/out/persistence/recibo-donacion.entity.js';
import { OfertasDonacionController } from './ofertas-donacion.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OfertaDonacionEntity,
      DonacionEntity,
      ItemDonacionEntity,
      ReciboDonacionEntity,
    ]),
    InventarioModule,
  ],
  controllers: [OfertasDonacionController, DonacionesController],
  providers: [
    OfertasDonacionUseCase,
    DonacionesUseCase,
    ReciboDonacionUseCase,
    {
      provide: DONACION_REPOSITORY_PORT,
      useClass: DonacionTypeOrmAdapter,
    },
    {
      provide: RECIBO_PDF_GENERATOR_PORT,
      useClass: ReciboPdfGeneratorAdapter,
    },
  ],
  exports: [
    OfertasDonacionUseCase,
    DonacionesUseCase,
    ReciboDonacionUseCase,
    DONACION_REPOSITORY_PORT,
  ],
})
export class DonacionesModule {}
