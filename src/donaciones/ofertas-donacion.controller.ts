import {
  Body,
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
import { OfertasDonacionUseCase } from './application/use-cases/ofertas-donacion.use-case.js';
import {
  AceptarOfertaDonacionDto,
  CrearOfertaDonacionDto,
  RechazarOfertaDonacionDto,
} from './dto/crear-donacion.dto.js';
import {
  OfertaDonacionResponseDto,
  QueryOfertasDonacionDto,
  RespuestaPaginadaOfertasDto,
} from './dto/donacion-response.dto.js';
import {
  extraerRolNombre,
  extraerUsuarioId,
  type RequestConUsuario,
} from './utils/request-usuario.util.js';

@ApiTags('ofertas-donacion')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ofertas-donacion')
export class OfertasDonacionController {
  constructor(private readonly ofertasUseCase: OfertasDonacionUseCase) {}

  @Post()
  @Roles(RolEnum.DONANTE, RolEnum.COORDINADORA)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar nueva oferta de donación y notificar a la Coordinadora (RF-11)',
    description:
      'Permite al donante (o coordinadora) registrar una oferta con ítems y cantidad estimada, notificando automáticamente a la Coordinadora.',
  })
  @ApiResponse({ status: 201, type: OfertaDonacionResponseDto })
  async crearOferta(
    @Body() dto: CrearOfertaDonacionDto,
    @Request() req: RequestConUsuario,
  ): Promise<OfertaDonacionResponseDto> {
    return this.ofertasUseCase.crearOferta(dto, extraerUsuarioId(req));
  }

  @Get()
  @Roles(RolEnum.COORDINADORA, RolEnum.DONANTE)
  @ApiOperation({
    summary: 'Consultar ofertas de donación (la Coordinadora ve todas; el Donante solo las suyas)',
  })
  @ApiResponse({ status: 200, type: RespuestaPaginadaOfertasDto })
  async consultarOfertas(
    @Query() query: QueryOfertasDonacionDto,
    @Request() req: RequestConUsuario,
  ): Promise<RespuestaPaginadaOfertasDto> {
    const rol = extraerRolNombre(req);
    const filtros = {
      estado: query.estado,
      page: query.page,
      limit: query.limit,
      donanteId: rol === RolEnum.DONANTE ? extraerUsuarioId(req) : undefined,
    };
    return this.ofertasUseCase.consultarOfertas(filtros);
  }

  @Get(':id')
  @Roles(RolEnum.COORDINADORA, RolEnum.DONANTE)
  @ApiOperation({ summary: 'Consultar detalle de una oferta de donación por ID' })
  @ApiParam({ name: 'id', description: 'UUID de la oferta' })
  @ApiResponse({ status: 200, type: OfertaDonacionResponseDto })
  @ApiResponse({ status: 404, description: 'Oferta no encontrada' })
  async consultarPorId(
    @Param('id') id: string,
    @Request() req: RequestConUsuario,
  ): Promise<OfertaDonacionResponseDto> {
    return this.ofertasUseCase.consultarOfertaPorId(
      id,
      extraerUsuarioId(req),
      extraerRolNombre(req),
    );
  }

  @Patch(':id/aceptar')
  @Roles(RolEnum.COORDINADORA)
  @ApiOperation({
    summary: 'Aceptar oferta de donación tras verificar capacidad de inventario (RF-11)',
    description:
      'Exclusivo para COORDINADORA. Verifica capacidad en inventario, acepta la oferta y genera confirmación automática al donante.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la oferta' })
  @ApiResponse({ status: 200, type: OfertaDonacionResponseDto })
  @ApiResponse({ status: 400, description: 'Oferta ya revisada' })
  @ApiResponse({ status: 409, description: 'Capacidad de inventario excedida' })
  async aceptarOferta(
    @Param('id') id: string,
    @Body() dto: AceptarOfertaDonacionDto,
    @Request() req: RequestConUsuario,
  ): Promise<OfertaDonacionResponseDto> {
    return this.ofertasUseCase.aceptarOferta(id, dto, extraerUsuarioId(req));
  }

  @Patch(':id/rechazar')
  @Roles(RolEnum.COORDINADORA)
  @ApiOperation({
    summary: 'Rechazar oferta de donación sin crear registro de donación (RF-11)',
    description:
      'Exclusivo para COORDINADORA. Registra el motivo de rechazo y notifica al donante sin crear donación.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la oferta' })
  @ApiResponse({ status: 200, type: OfertaDonacionResponseDto })
  async rechazarOferta(
    @Param('id') id: string,
    @Body() dto: RechazarOfertaDonacionDto,
    @Request() req: RequestConUsuario,
  ): Promise<OfertaDonacionResponseDto> {
    return this.ofertasUseCase.rechazarOferta(id, dto, extraerUsuarioId(req));
  }
}
