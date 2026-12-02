import {
  Controller,
  Get,
  Header,
  Query,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiProduces,
  ApiPropertyOptional,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Equals, IsDateString, Matches, ValidateIf } from 'class-validator';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { RolEnum } from '../usuarios/enums/rol.enum.js';
import { ExportarBeneficiariosService } from './application/exportar-beneficiarios.service.js';

const XLSX =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

class RangoExportacionDto {
  @ApiPropertyOptional({
    format: 'date',
    description: 'Primer día del rango, inclusive, en hora colombiana',
  })
  @ValidateIf((_dto, valor: unknown) => valor !== undefined)
  @Matches(FECHA)
  @IsDateString({ strict: true })
  desde?: string;

  @ApiPropertyOptional({
    format: 'date',
    description: 'Último día del rango, inclusive, en hora colombiana',
  })
  @ValidateIf((_dto, valor: unknown) => valor !== undefined)
  @Matches(FECHA)
  @IsDateString({ strict: true })
  hasta?: string;
}

class ConsultaExportacionDto extends RangoExportacionDto {
  @ApiPropertyOptional({
    type: Boolean,
    description: 'Aceptación para exportar por asistencia en el rango',
  })
  @Transform(({ value }) => (value === 'true' ? true : value))
  @ValidateIf((_dto, valor: unknown) => valor !== undefined)
  @Equals(true)
  responsabilidadAceptada?: true;
}

@ApiTags('Exportaciones')
@ApiBearerAuth()
@ApiBadRequestResponse()
@ApiUnauthorizedResponse()
@ApiForbiddenResponse()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RolEnum.PRESIDENTE_JAC)
@Controller('exportaciones')
export class ExportacionesController {
  constructor(private readonly servicio: ExportarBeneficiariosService) {}

  @Get('beneficiarios/resumen')
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({
    schema: {
      type: 'object',
      required: ['asistieron', 'incluidas', 'excluidas'],
      properties: {
        asistieron: { type: 'integer', minimum: 0 },
        incluidas: { type: 'integer', minimum: 0 },
        excluidas: { type: 'integer', minimum: 0 },
      },
    },
  })
  resumir(@Query() filtros: RangoExportacionDto) {
    return this.servicio.resumir(filtros);
  }

  @Get('beneficiarios.xlsx')
  @Header('Cache-Control', 'no-store')
  @ApiProduces(XLSX)
  @ApiOkResponse({
    schema: { type: 'string', format: 'binary' },
    headers: {
      'Content-Disposition': {
        schema: {
          type: 'string',
          example: 'attachment; filename="beneficiarios.xlsx"',
        },
      },
      'Cache-Control': { schema: { type: 'string', example: 'no-store' } },
    },
  })
  async exportar(
    @Query() filtros: ConsultaExportacionDto,
    @Req() { user }: { user: { id: string } },
  ) {
    const archivo = await this.servicio.ejecutar(filtros, user.id);
    return new StreamableFile(archivo, {
      type: XLSX,
      disposition: 'attachment; filename="beneficiarios.xlsx"',
    });
  }
}
