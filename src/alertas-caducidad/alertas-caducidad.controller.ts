import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { RolEnum } from '../usuarios/enums/rol.enum.js';
import { ConsultarNotificacionesUseCase } from './application/use-cases/consultar-notificaciones.use-case.js';
import { EvaluarCaducidadLotesUseCase } from './application/use-cases/evaluar-caducidad-lotes.use-case.js';
import {
  NotificacionCaducidadDto,
  RespuestaPaginadaNotificacionesDto,
  ResumenEvaluacionCaducidadDto,
} from './dto/notificacion-caducidad.dto.js';
import { QueryNotificacionesDto } from './dto/query-notificaciones.dto.js';

@ApiTags('notificaciones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notificaciones')
export class AlertasCaducidadController {
  constructor(
    private readonly consultarNotificacionesUseCase: ConsultarNotificacionesUseCase,
    private readonly evaluarCaducidadLotesUseCase: EvaluarCaducidadLotesUseCase,
  ) {}

  @Get()
  @Roles(RolEnum.COORDINADORA)
  @ApiOperation({
    summary: 'Consultar notificaciones preventivas de caducidad y bloqueos de lotes (RF-09)',
    description:
      'Retorna las alertas preventivas y bloqueos automáticos generados para la Coordinadora, con filtros por tipo y estado de lectura.',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado paginado de notificaciones de caducidad',
    type: RespuestaPaginadaNotificacionesDto,
  })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  @ApiResponse({ status: 403, description: 'Rol no autorizado (solo COORDINADORA)' })
  async consultarNotificaciones(
    @Query() query: QueryNotificacionesDto,
  ): Promise<RespuestaPaginadaNotificacionesDto> {
    return this.consultarNotificacionesUseCase.consultar(query);
  }

  @Patch(':id/leida')
  @Roles(RolEnum.COORDINADORA)
  @ApiOperation({
    summary: 'Marcar notificación de caducidad como leída (RF-09)',
    description:
      'Registra la lectura de la alerta por parte de la Coordinadora manteniendo la trazabilidad.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la notificación' })
  @ApiResponse({ status: 200, type: NotificacionCaducidadDto })
  @ApiResponse({ status: 404, description: 'Notificación no encontrada' })
  async marcarComoLeida(
    @Param('id') id: string,
    @Request() req: { user?: { id?: string; sub?: string } },
  ): Promise<NotificacionCaducidadDto> {
    const usuarioId = req.user?.id ?? req.user?.sub ?? 'sistema';
    return this.consultarNotificacionesUseCase.marcarComoLeida(id, usuarioId);
  }

  @Post('evaluar')
  @Roles(RolEnum.COORDINADORA)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Ejecutar manualmente la evaluación de caducidad de lotes (RF-09)',
    description:
      'Evalúa de inmediato los lotes disponibles para emitir alertas preventivas y bloquear los vencidos sin descartarlos.',
  })
  @ApiResponse({ status: 200, type: ResumenEvaluacionCaducidadDto })
  async evaluarCaducidadManual(): Promise<ResumenEvaluacionCaducidadDto> {
    return this.evaluarCaducidadLotesUseCase.execute();
  }
}
