import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import { DonacionesUseCase } from './application/use-cases/donaciones.use-case.js';
import { CrearDonacionDto } from './dto/crear-donacion.dto.js';
import {
  DonacionResponseDto,
  QueryDonacionesDto,
  RespuestaPaginadaDonacionesDto,
} from './dto/donacion-response.dto.js';
import {
  extraerRolNombre,
  extraerUsuarioId,
  type RequestConUsuario,
} from './utils/request-usuario.util.js';

@ApiTags('donaciones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('donaciones')
export class DonacionesController {
  constructor(private readonly donacionesUseCase: DonacionesUseCase) {}

  @Post()
  @Roles(RolEnum.COORDINADORA)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar donación recibida con peso estimado o medido (RF-11)',
    description:
      'Exclusivo para COORDINADORA. Registra una donación efectiva indicando obligatoriamente el peso final y si este es ESTIMADO o MEDIDO.',
  })
  @ApiResponse({ status: 201, type: DonacionResponseDto })
  @ApiResponse({ status: 400, description: 'Datos inválidos o oferta vinculada no aceptada' })
  @ApiResponse({ status: 409, description: 'La oferta ya tiene una donación registrada' })
  async registrarDonacion(
    @Body() dto: CrearDonacionDto,
    @Request() req: RequestConUsuario,
  ): Promise<DonacionResponseDto> {
    return this.donacionesUseCase.registrarDonacion(dto, extraerUsuarioId(req));
  }

  @Get()
  @Roles(RolEnum.COORDINADORA, RolEnum.PRESIDENTE_JAC, RolEnum.DONANTE)
  @ApiOperation({ summary: 'Consultar donaciones recibidas con paginación y filtros' })
  @ApiResponse({ status: 200, type: RespuestaPaginadaDonacionesDto })
  async consultarDonaciones(
    @Query() query: QueryDonacionesDto,
    @Request() req: RequestConUsuario,
  ): Promise<RespuestaPaginadaDonacionesDto> {
    const rol = extraerRolNombre(req);
    const filtros = {
      tipoPeso: query.tipoPeso,
      page: query.page,
      limit: query.limit,
      donanteId: rol === RolEnum.DONANTE ? extraerUsuarioId(req) : undefined,
    };
    return this.donacionesUseCase.consultarDonaciones(filtros);
  }

  @Get(':id')
  @Roles(RolEnum.COORDINADORA, RolEnum.PRESIDENTE_JAC, RolEnum.DONANTE)
  @ApiOperation({ summary: 'Consultar detalle de una donación recibida por ID' })
  @ApiParam({ name: 'id', description: 'UUID de la donación' })
  @ApiResponse({ status: 200, type: DonacionResponseDto })
  @ApiResponse({ status: 404, description: 'Donación no encontrada' })
  async consultarPorId(
    @Param('id') id: string,
    @Request() req: RequestConUsuario,
  ): Promise<DonacionResponseDto> {
    return this.donacionesUseCase.consultarDonacionPorId(
      id,
      extraerUsuarioId(req),
      extraerRolNombre(req),
    );
  }
}
