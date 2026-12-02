import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConvocatoriaTurno } from './entities/convocatoria-turno.entity.js';
import { DisponibilidadVoluntario } from './entities/disponibilidad-voluntario.entity.js';
import { AsignacionTarea } from './entities/asignacion-tarea.entity.js';
import { CONVOCATORIA_REPOSITORY_PORT } from './domain/ports/convocatoria-repository.port.js';
import { DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT } from './domain/ports/disponibilidad-voluntario-repository.port.js';
import { ASIGNACION_TAREA_REPOSITORY_PORT } from './domain/ports/asignacion-tarea-repository.port.js';
import { ConvocatoriaTypeOrmAdapter } from './infrastructure/adapters/out/persistence/convocatoria-typeorm.adapter.js';
import { DisponibilidadVoluntarioTypeOrmAdapter } from './infrastructure/adapters/out/persistence/disponibilidad-voluntario-typeorm.adapter.js';
import { AsignacionTareaTypeOrmAdapter } from './infrastructure/adapters/out/persistence/asignacion-tarea-typeorm.adapter.js';
import { PublicarConvocatoriaUseCase } from './application/use-cases/publicar-convocatoria.use-case.js';
import { CancelarConvocatoriaUseCase } from './application/use-cases/cancelar-convocatoria.use-case.js';
import { ConsultarConvocatoriasUseCase } from './application/use-cases/consultar-convocatorias.use-case.js';
import { RegistrarDisponibilidadUseCase } from './application/use-cases/registrar-disponibilidad.use-case.js';
import { CancelarDisponibilidadUseCase } from './application/use-cases/cancelar-disponibilidad.use-case.js';
import { ConsultarDisponibilidadesUseCase } from './application/use-cases/consultar-disponibilidades.use-case.js';
import { AsignarTareaUseCase } from './application/use-cases/asignar-tarea.use-case.js';
import { ActualizarAsignacionUseCase } from './application/use-cases/actualizar-asignacion.use-case.js';
import { ConsultarAsignacionesUseCase } from './application/use-cases/consultar-asignaciones.use-case.js';
import { MarcarAsistenciaUseCase } from './application/use-cases/marcar-asistencia.use-case.js';
import { VoluntariadoController } from './voluntariado.controller.js';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { InduccionModule } from '../induccion/induccion.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ConvocatoriaTurno,
      DisponibilidadVoluntario,
      AsignacionTarea,
    ]),
    UsuariosModule,
    InduccionModule,
  ],
  controllers: [VoluntariadoController],
  providers: [
    PublicarConvocatoriaUseCase,
    CancelarConvocatoriaUseCase,
    ConsultarConvocatoriasUseCase,
    RegistrarDisponibilidadUseCase,
    CancelarDisponibilidadUseCase,
    ConsultarDisponibilidadesUseCase,
    AsignarTareaUseCase,
    ActualizarAsignacionUseCase,
    ConsultarAsignacionesUseCase,
    MarcarAsistenciaUseCase,
    {
      provide: CONVOCATORIA_REPOSITORY_PORT,
      useClass: ConvocatoriaTypeOrmAdapter,
    },
    {
      provide: DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT,
      useClass: DisponibilidadVoluntarioTypeOrmAdapter,
    },
    {
      provide: ASIGNACION_TAREA_REPOSITORY_PORT,
      useClass: AsignacionTareaTypeOrmAdapter,
    },
  ],
  exports: [
    CONVOCATORIA_REPOSITORY_PORT,
    DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT,
    ASIGNACION_TAREA_REPOSITORY_PORT,
    PublicarConvocatoriaUseCase,
    CancelarConvocatoriaUseCase,
    ConsultarConvocatoriasUseCase,
    RegistrarDisponibilidadUseCase,
    CancelarDisponibilidadUseCase,
    ConsultarDisponibilidadesUseCase,
    AsignarTareaUseCase,
    ActualizarAsignacionUseCase,
    ConsultarAsignacionesUseCase,
    MarcarAsistenciaUseCase,
  ],
})
export class VoluntariadoModule {}
