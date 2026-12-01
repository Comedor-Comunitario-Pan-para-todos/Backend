import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsUUID,
  Matches,
} from 'class-validator';
import { EstacionTrabajoEnum } from '../enums/estacion-trabajo.enum.js';

export class QueryAsignacionesDto {
  @ApiPropertyOptional({
    description: 'Filtrar asignaciones por convocatoria específica (UUID)',
  })
  @IsOptional()
  @IsUUID('all', { message: 'El identificador de convocatoria debe ser un UUID válido' })
  convocatoriaId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar asignaciones por voluntario específico (UUID)',
  })
  @IsOptional()
  @IsUUID('all', { message: 'El identificador de voluntario debe ser un UUID válido' })
  voluntarioUsuarioId?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por fecha de la jornada (AAAA-MM-DD)',
    example: '2026-12-05',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha debe tener formato AAAA-MM-DD',
  })
  fecha?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por estación de trabajo',
    enum: EstacionTrabajoEnum,
  })
  @IsOptional()
  @IsEnum(EstacionTrabajoEnum)
  estacionTrabajo?: EstacionTrabajoEnum;

  @ApiPropertyOptional({
    description: 'Filtrar por estado de asistencia confirmada',
    example: true,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean({ message: 'asistenciaConfirmada debe ser un booleano' })
  asistenciaConfirmada?: boolean;
}
