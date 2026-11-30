import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConvocatoriaTurno } from './entities/convocatoria-turno.entity.js';
import { DisponibilidadVoluntario } from './entities/disponibilidad-voluntario.entity.js';
import { CONVOCATORIA_REPOSITORY_PORT } from './domain/ports/convocatoria-repository.port.js';
import { DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT } from './domain/ports/disponibilidad-voluntario-repository.port.js';
import { ConvocatoriaTypeOrmAdapter } from './infrastructure/adapters/out/persistence/convocatoria-typeorm.adapter.js';
import { DisponibilidadVoluntarioTypeOrmAdapter } from './infrastructure/adapters/out/persistence/disponibilidad-voluntario-typeorm.adapter.js';
import { PublicarConvocatoriaUseCase } from './application/use-cases/publicar-convocatoria.use-case.js';
import { ConsultarConvocatoriasUseCase } from './application/use-cases/consultar-convocatorias.use-case.js';
import { RegistrarDisponibilidadUseCase } from './application/use-cases/registrar-disponibilidad.use-case.js';
import { CancelarDisponibilidadUseCase } from './application/use-cases/cancelar-disponibilidad.use-case.js';
import { ConsultarDisponibilidadesUseCase } from './application/use-cases/consultar-disponibilidades.use-case.js';
import { VoluntariadoController } from './voluntariado.controller.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConvocatoriaTurno, DisponibilidadVoluntario]),
    UsuariosModule,
  ],
  controllers: [VoluntariadoController],
  providers: [
    PublicarConvocatoriaUseCase,
    ConsultarConvocatoriasUseCase,
    RegistrarDisponibilidadUseCase,
    CancelarDisponibilidadUseCase,
    ConsultarDisponibilidadesUseCase,
    {
      provide: CONVOCATORIA_REPOSITORY_PORT,
      useClass: ConvocatoriaTypeOrmAdapter,
    },
    {
      provide: DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT,
      useClass: DisponibilidadVoluntarioTypeOrmAdapter,
    },
  ],
  exports: [
    CONVOCATORIA_REPOSITORY_PORT,
    DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT,
    PublicarConvocatoriaUseCase,
    ConsultarConvocatoriasUseCase,
    RegistrarDisponibilidadUseCase,
    CancelarDisponibilidadUseCase,
    ConsultarDisponibilidadesUseCase,
  ],
})
export class VoluntariadoModule {}
