import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { EstadoConvocatoriaEnum } from '../enums/estado-convocatoria.enum.js';
import { FranjaHorariaEnum } from '../enums/franja-horaria.enum.js';

export class QueryConvocatoriasDto {
  @ApiPropertyOptional({
    description: 'Número de página a consultar',
    default: 1,
    minimum: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    description: 'Cantidad de registros por página',
    default: 10,
    minimum: 1,
    maximum: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Filtrar por fecha exacta (AAAA-MM-DD)',
    example: '2026-12-05',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha debe tener el formato AAAA-MM-DD',
  })
  fecha?: string;

  @ApiPropertyOptional({
    description: 'Filtrar desde fecha inicial (AAAA-MM-DD)',
    example: '2026-12-01',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha desde debe tener el formato AAAA-MM-DD',
  })
  desde?: string;

  @ApiPropertyOptional({
    description: 'Filtrar hasta fecha final (AAAA-MM-DD)',
    example: '2026-12-31',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha hasta debe tener el formato AAAA-MM-DD',
  })
  hasta?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por franja horaria',
    enum: FranjaHorariaEnum,
  })
  @IsOptional()
  @IsEnum(FranjaHorariaEnum)
  franjaHoraria?: FranjaHorariaEnum;

  @ApiPropertyOptional({
    description: 'Filtrar por estado de la convocatoria',
    enum: EstadoConvocatoriaEnum,
  })
  @IsOptional()
  @IsEnum(EstadoConvocatoriaEnum)
  estado?: EstadoConvocatoriaEnum;
}
