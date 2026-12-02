import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { RolEnum } from '../usuarios/enums/rol.enum.js';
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
import { PublicarConvocatoriaDto } from './dto/publicar-convocatoria.dto.js';
import { RegistrarDisponibilidadDto } from './dto/registrar-disponibilidad.dto.js';
import { CancelarDisponibilidadDto } from './dto/cancelar-disponibilidad.dto.js';
import { QueryConvocatoriasDto } from './dto/query-convocatorias.dto.js';
import {
  ConvocatoriaResponseDto,
  RespuestaPaginadaConvocatoriasDto,
} from './dto/convocatoria-response.dto.js';
import { DisponibilidadResponseDto } from './dto/disponibilidad-response.dto.js';
import { AsignarTareaDto } from './dto/asignar-tarea.dto.js';
import { ActualizarAsignacionDto } from './dto/actualizar-asignacion.dto.js';
import { MarcarAsistenciaDto } from './dto/marcar-asistencia.dto.js';
import { QueryAsignacionesDto } from './dto/query-asignaciones.dto.js';
import { AsignacionResponseDto } from './dto/asignacion-response.dto.js';

@ApiTags('Voluntariado, Convocatorias y Asignación de Tareas (RF-13, RF-14)')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'No autenticado o token JWT inválido' })
@ApiForbiddenResponse({ description: 'Acceso denegado: rol no autorizado' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('voluntariado')
export class VoluntariadoController {
  constructor(
    private readonly publicarConvocatoriaUseCase: PublicarConvocatoriaUseCase,
    private readonly cancelarConvocatoriaUseCase: CancelarConvocatoriaUseCase,
    private readonly consultarConvocatoriasUseCase: ConsultarConvocatoriasUseCase,
    private readonly registrarDisponibilidadUseCase: RegistrarDisponibilidadUseCase,
    private readonly cancelarDisponibilidadUseCase: CancelarDisponibilidadUseCase,
    private readonly consultarDisponibilidadesUseCase: ConsultarDisponibilidadesUseCase,
    private readonly asignarTareaUseCase: AsignarTareaUseCase,
    private readonly actualizarAsignacionUseCase: ActualizarAsignacionUseCase,
    private readonly consultarAsignacionesUseCase: ConsultarAsignacionesUseCase,
    private readonly marcarAsistenciaUseCase: MarcarAsistenciaUseCase,
  ) {}

  @Post('convocatorias')
  @Roles(RolEnum.COORDINADORA)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Publicar una nueva convocatoria de turnos de voluntariado (RF-13, HU-14)',
    description:
      'Permite a la Coordinadora abrir cupos de voluntariado por fecha, horario y franja horaria. Rechaza fechas pasadas y aplica restricción única por fecha y franja.',
  })
  @ApiCreatedResponse({
    description: 'Convocatoria publicada exitosamente',
    type: ConvocatoriaResponseDto,
  })
  @ApiConflictResponse({
    description: 'Ya existe una convocatoria activa para la fecha y franja horaria indicadas',
  })
  async publicarConvocatoria(
    @Body() dto: PublicarConvocatoriaDto,
    @Req() req: any,
  ): Promise<ConvocatoriaResponseDto> {
    const usuarioId = req.user?.id;
    return await this.publicarConvocatoriaUseCase.execute({
      fecha: dto.fecha,
      franjaHoraria: dto.franjaHoraria,
      horaInicio: dto.horaInicio,
      horaFin: dto.horaFin,
      cuposTotales: dto.cuposTotales,
      creadoPorUsuarioId: usuarioId,
    });
  }

  @Get('convocatorias')
  @Roles(RolEnum.COORDINADORA, RolEnum.VOLUNTARIO, RolEnum.PRESIDENTE_JAC)
  @ApiOperation({
    summary: 'Listar convocatorias con filtros y paginación (RF-13, HU-14)',
    description:
      'Permite consultar convocatorias de turnos con filtros por fecha, rango, franja y estado.',
  })
  @ApiOkResponse({
    description: 'Listado paginado de convocatorias',
    type: RespuestaPaginadaConvocatoriasDto,
  })
  async consultarConvocatorias(
    @Query() query: QueryConvocatoriasDto,
  ): Promise<RespuestaPaginadaConvocatoriasDto> {
    return await this.consultarConvocatoriasUseCase.execute(query);
  }

  @Get('convocatorias/:id')
  @Roles(RolEnum.COORDINADORA, RolEnum.VOLUNTARIO, RolEnum.PRESIDENTE_JAC)
  @ApiOperation({
    summary: 'Consultar detalle de una convocatoria por ID (RF-13)',
  })
  @ApiOkResponse({
    description: 'Detalle de la convocatoria encontrada',
    type: ConvocatoriaResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Convocatoria no encontrada' })
  async obtenerConvocatoriaPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ConvocatoriaResponseDto> {
    return await this.consultarConvocatoriasUseCase.findById(id);
  }

  @Patch('convocatorias/:id/cancelar')
  @Roles(RolEnum.COORDINADORA)
  @ApiOperation({
    summary: 'Cancelar una convocatoria publicada y liberar la fecha y franja horaria (RF-13, #52)',
    description:
      'Permite a la Coordinadora cancelar una convocatoria, cancelando sus postulaciones asociadas y liberando la franja para publicar nuevamente.',
  })
  @ApiOkResponse({
    description: 'Convocatoria cancelada exitosamente',
    type: ConvocatoriaResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Convocatoria no encontrada' })
  async cancelarConvocatoria(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ConvocatoriaResponseDto> {
    return await this.cancelarConvocatoriaUseCase.execute(id);
  }

  @Post('disponibilidad')
  @Roles(RolEnum.VOLUNTARIO, RolEnum.COORDINADORA)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar o confirmar disponibilidad para un turno publicado (RF-13, HU-15)',
    description:
      'Permite al voluntario postularse a una convocatoria con cupos disponibles. Bloquea si no hay cupo o si ya está postulado.',
  })
  @ApiCreatedResponse({
    description: 'Disponibilidad registrada exitosamente',
    type: DisponibilidadResponseDto,
  })
  @ApiConflictResponse({
    description: 'El voluntario ya se encuentra registrado en esta convocatoria',
  })
  async registrarDisponibilidad(
    @Body() dto: RegistrarDisponibilidadDto,
    @Req() req: any,
  ): Promise<DisponibilidadResponseDto> {
    const usuarioId = req.user?.id;
    return await this.registrarDisponibilidadUseCase.execute({
      convocatoriaId: dto.convocatoriaId,
      voluntarioUsuarioId: usuarioId,
      observaciones: dto.observaciones,
    });
  }

  @Get('disponibilidad')
  @Roles(RolEnum.COORDINADORA, RolEnum.VOLUNTARIO)
  @ApiOperation({
    summary: 'Consultar disponibilidades y postulaciones registradas (RF-13)',
    description:
      'La Coordinadora puede consultar todos los voluntarios postulados a una convocatoria. El voluntario puede ver sus propias postulaciones.',
  })
  @ApiOkResponse({
    description: 'Listado de postulaciones encontradas',
    type: [DisponibilidadResponseDto],
  })
  async consultarDisponibilidades(
    @Query('convocatoriaId') convocatoriaId?: string,
    @Req() req?: any,
  ): Promise<DisponibilidadResponseDto[]> {
    const userRole = req.user?.rol?.nombre;
    const voluntarioUsuarioId =
      userRole === RolEnum.VOLUNTARIO ? req.user?.id : undefined;

    return await this.consultarDisponibilidadesUseCase.execute({
      convocatoriaId,
      voluntarioUsuarioId,
    });
  }

  @Patch('disponibilidad/:id/cancelar')
  @Roles(RolEnum.VOLUNTARIO, RolEnum.COORDINADORA)
  @ApiOperation({
    summary: 'Cancelar postulación de disponibilidad y liberar cupo (RF-13, HU-15)',
    description:
      'Permite al voluntario (o a la Coordinadora) cancelar su turno reservado, liberando el cupo en la convocatoria.',
  })
  @ApiOkResponse({
    description: 'Disponibilidad cancelada y cupo liberado',
    type: DisponibilidadResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Postulación no encontrada' })
  async cancelarDisponibilidad(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelarDisponibilidadDto,
    @Req() req: any,
  ): Promise<DisponibilidadResponseDto> {
    const usuarioId = req.user?.id;
    return await this.cancelarDisponibilidadUseCase.execute({
      disponibilidadId: id,
      solicitanteUsuarioId: usuarioId,
      motivo: dto?.motivo,
    });
  }

  // --- Endpoints de Asignación de Tareas por Turno (RF-14, HU-16) ---

  @Post('asignaciones')
  @Roles(RolEnum.COORDINADORA)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Asignar puesto/estación de trabajo a un voluntario (RF-14, HU-16)',
    description:
      'Permite a la Coordinadora asignar una estación de trabajo (Reja, Cocina, Servido, Lavado) a un voluntario confirmado bajo regla 1:1.',
  })
  @ApiCreatedResponse({
    description: 'Puesto asignado exitosamente al voluntario',
    type: AsignacionResponseDto,
  })
  @ApiConflictResponse({
    description: 'El voluntario ya cuenta con una estación asignada o su postulación fue cancelada',
  })
  async asignarTarea(
    @Body() dto: AsignarTareaDto,
    @Req() req: any,
  ): Promise<AsignacionResponseDto> {
    const coordinadoraUsuarioId = req.user?.id;
    return await this.asignarTareaUseCase.execute({
      disponibilidadId: dto.disponibilidadId,
      estacionTrabajo: dto.estacionTrabajo,
      notasDesempeno: dto.notasDesempeno,
      coordinadoraUsuarioId,
    });
  }

  @Patch('asignaciones/:id')
  @Roles(RolEnum.COORDINADORA)
  @ApiOperation({
    summary: 'Cambiar la estación de trabajo de una asignación existente (RF-14, #54)',
    description:
      'Permite a la Coordinadora reasignar el puesto de trabajo (Reja, Cocina, Servido o Lavado) a un voluntario ya asignado.',
  })
  @ApiOkResponse({
    description: 'Puesto actualizado exitosamente',
    type: AsignacionResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Asignación no encontrada' })
  @ApiConflictResponse({ description: 'La postulación del voluntario fue cancelada' })
  async actualizarAsignacion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarAsignacionDto,
    @Req() req: any,
  ): Promise<AsignacionResponseDto> {
    const coordinadoraUsuarioId = req.user?.id;
    return await this.actualizarAsignacionUseCase.execute({
      asignacionId: id,
      estacionTrabajo: dto.estacionTrabajo,
      notasDesempeno: dto.notasDesempeno,
      coordinadoraUsuarioId,
    });
  }

  @Get('asignaciones')
  @Roles(RolEnum.COORDINADORA, RolEnum.VOLUNTARIO)
  @ApiOperation({
    summary: 'Consultar asignaciones operativas de tareas (RF-14, HU-16)',
    description:
      'Permite consultar las asignaciones de tareas por convocatoria, fecha o voluntario. Los voluntarios solo ven sus propias asignaciones.',
  })
  @ApiOkResponse({
    description: 'Listado de asignaciones de tareas operativas',
    type: [AsignacionResponseDto],
  })
  async consultarAsignaciones(
    @Query() query: QueryAsignacionesDto,
    @Req() req: any,
  ): Promise<AsignacionResponseDto[]> {
    const userRole = req.user?.rol?.nombre;
    const voluntarioUsuarioId =
      userRole === RolEnum.VOLUNTARIO
        ? req.user?.id
        : query.voluntarioUsuarioId;

    return await this.consultarAsignacionesUseCase.execute({
      convocatoriaId: query.convocatoriaId,
      voluntarioUsuarioId,
      fecha: query.fecha,
      estacionTrabajo: query.estacionTrabajo,
      asistenciaConfirmada: query.asistenciaConfirmada,
    });
  }

  @Get('asignaciones/:id')
  @Roles(RolEnum.COORDINADORA, RolEnum.VOLUNTARIO)
  @ApiOperation({
    summary: 'Consultar detalle de una asignación por ID (RF-14)',
  })
  @ApiOkResponse({
    description: 'Detalle de la asignación de tarea',
    type: AsignacionResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Asignación no encontrada' })
  async obtenerAsignacionPorId(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AsignacionResponseDto> {
    return await this.consultarAsignacionesUseCase.findById(id);
  }

  @Patch('asignaciones/:id/asistencia')
  @Roles(RolEnum.COORDINADORA)
  @ApiOperation({
    summary: 'Confirmar asistencia presencial del voluntario en su estación (RF-14)',
    description:
      'Permite a la Coordinadora validar la presencia física del voluntario asignado en la jornada de servicio.',
  })
  @ApiOkResponse({
    description: 'Asistencia y notas actualizadas exitosamente',
    type: AsignacionResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Asignación no encontrada' })
  async marcarAsistencia(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: MarcarAsistenciaDto,
    @Req() req: any,
  ): Promise<AsignacionResponseDto> {
    const usuarioCoordinadoraId = req.user?.id;
    return await this.marcarAsistenciaUseCase.execute({
      asignacionId: id,
      asistenciaConfirmada: dto.asistenciaConfirmada,
      notasDesempeno: dto.notasDesempeno,
      usuarioCoordinadoraId,
    });
  }
}
