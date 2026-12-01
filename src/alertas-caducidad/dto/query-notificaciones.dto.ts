import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { TipoNotificacionCaducidadEnum } from '../domain/models/notificacion-caducidad.model.js';

export class QueryNotificacionesDto {
  @ApiPropertyOptional({
    description: 'Filtrar por tipo de alerta preventiva o bloqueo',
    enum: TipoNotificacionCaducidadEnum,
  })
  @IsEnum(TipoNotificacionCaducidadEnum)
  @IsOptional()
  tipo?: TipoNotificacionCaducidadEnum;

  @ApiPropertyOptional({
    description: 'Filtrar por estado de lectura (true / false)',
    example: false,
  })
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  @IsOptional()
  leida?: boolean;

  @ApiPropertyOptional({ description: 'Número de página', default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Cantidad por página', default: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 10;
}
