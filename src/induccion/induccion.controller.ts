import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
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
import { ConsultarInduccionUseCase } from './application/use-cases/consultar-induccion.use-case.js';
import { ActualizarProgresoInduccionUseCase } from './application/use-cases/actualizar-progreso-induccion.use-case.js';
import { ActualizarProgresoInduccionDto } from './dto/actualizar-progreso-induccion.dto.js';
import {
  GuiaInduccionResponseDto,
  ProgresoInduccionDto,
} from './dto/induccion-response.dto.js';

@ApiTags('Inducción de Voluntarios (RF-15)')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'No autenticado o token JWT inválido' })
@ApiForbiddenResponse({ description: 'Acceso denegado: rol no autorizado' })
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolEnum.COORDINADORA, RolEnum.VOLUNTARIO)
@Controller('induccion')
export class InduccionController {
  constructor(
    private readonly consultarInduccionUseCase: ConsultarInduccionUseCase,
    private readonly actualizarProgresoUseCase: ActualizarProgresoInduccionUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Consultar la guía/checklist básica de inducción y el progreso del usuario (RF-15, HU-17)',
    description:
      'Retorna los temas activos de inducción ordenados y la lista de módulos marcados como leídos por el usuario autenticado en sesión.',
  })
  @ApiOkResponse({
    description: 'Guía de inducción y avance obtenidos correctamente',
    type: GuiaInduccionResponseDto,
  })
  async consultar(@Req() req: any): Promise<GuiaInduccionResponseDto> {
    const usuarioId = req.user?.id;
    return this.consultarInduccionUseCase.execute(usuarioId);
  }

  @Patch('progreso')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Marcar o desmarcar un tema de inducción como leído (RF-15, HU-17)',
    description:
      'Persiste de forma idempotente el progreso de lectura de un módulo de inducción para el usuario autenticado y retorna el listado actualizado de módulos leídos.',
  })
  @ApiOkResponse({
    description: 'Progreso de inducción actualizado correctamente',
    type: ProgresoInduccionDto,
  })
  @ApiBadRequestResponse({
    description: 'Datos inválidos o campos desconocidos en la solicitud',
  })
  @ApiNotFoundResponse({
    description: 'El módulo de inducción indicado no existe',
  })
  async actualizarProgreso(
    @Body() dto: ActualizarProgresoInduccionDto,
    @Req() req: any,
  ): Promise<ProgresoInduccionDto> {
    const usuarioId = req.user?.id;
    return this.actualizarProgresoUseCase.execute({
      usuarioId,
      moduloId: dto.moduloId,
      leido: dto.leido,
    });
  }
}
