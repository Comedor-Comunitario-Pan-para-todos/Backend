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
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { RolEnum } from '../usuarios/enums/rol.enum.js';
import { DonacionesUseCase } from './application/use-cases/donaciones.use-case.js';
import { ReciboDonacionUseCase } from './application/use-cases/recibo-donacion.use-case.js';
import {
  CrearDonacionDto,
  GenerarReciboDonacionDto,
} from './dto/crear-donacion.dto.js';
import {
  DonacionResponseDto,
  QueryDonacionesDto,
  ReciboDonacionResponseDto,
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
  constructor(
    private readonly donacionesUseCase: DonacionesUseCase,
    private readonly reciboUseCase: ReciboDonacionUseCase,
  ) {}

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

  @Post(':id/recibo')
  @Roles(RolEnum.COORDINADORA)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Emitir y guardar recibo o certificado oficial de donación (RF-12)',
    description:
      'Genera un recibo vinculado a la donación de origen con donante, ítems, fecha y peso. Advierte explícitamente si faltan datos sin bloquear en silencio.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la donación recibida' })
  @ApiResponse({ status: 201, type: ReciboDonacionResponseDto })
  @ApiResponse({ status: 404, description: 'Donación no encontrada' })
  @ApiResponse({ status: 409, description: 'Ya existe un recibo emitido para esta donación' })
  async emitirRecibo(
    @Param('id') id: string,
    @Body() dto: GenerarReciboDonacionDto,
    @Request() req: RequestConUsuario,
  ): Promise<ReciboDonacionResponseDto> {
    return this.reciboUseCase.emitirRecibo(id, extraerUsuarioId(req), dto);
  }

  @Get(':id/recibo.pdf')
  @Roles(RolEnum.COORDINADORA, RolEnum.PRESIDENTE_JAC, RolEnum.DONANTE)
  @ApiOperation({
    summary: 'Descargar recibo o certificado de donación en formato PDF (RF-12)',
    description:
      'Genera el archivo PDF descargable con donante, ítems, fecha, peso y advertencias por datos incompletos.',
  })
  @ApiParam({ name: 'id', description: 'UUID de la donación recibida' })
  @ApiProduces('application/pdf')
  @ApiResponse({ status: 200, description: 'Archivo PDF del recibo de donación' })
  @ApiResponse({ status: 403, description: 'Un DONANTE no puede descargar recibos de otro donante' })
  @ApiResponse({ status: 404, description: 'Donación no encontrada' })
  async descargarReciboPdf(
    @Param('id') id: string,
    @Request() req: RequestConUsuario,
    @Res() res: Response,
  ): Promise<void> {
    const resultado = await this.reciboUseCase.descargarReciboPdf(
      id,
      extraerUsuarioId(req),
      extraerRolNombre(req),
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="recibo-donacion-${resultado.codigoRecibo}.pdf"`,
    );
    res.setHeader('X-Advertencias-Count', String(resultado.advertencias.length));
    res.end(resultado.buffer);
  }
}
