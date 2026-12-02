import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { EstacionTrabajoEnum } from '../enums/estacion-trabajo.enum.js';

export class ActualizarAsignacionDto {
  @ApiProperty({
    description: 'Nueva estación de trabajo asignada para el turno operativo',
    enum: EstacionTrabajoEnum,
    example: EstacionTrabajoEnum.SERVIR_SALON,
  })
  @IsEnum(EstacionTrabajoEnum, {
    message:
      'La estación de trabajo debe ser CONTROL_REJA, COCINA_PESAJE, SERVIR_SALON o LAVADO_MENAJE',
  })
  @IsNotEmpty({ message: 'La estación de trabajo es obligatoria' })
  estacionTrabajo: EstacionTrabajoEnum;

  @ApiPropertyOptional({
    description: 'Notas u orientaciones actualizadas para la labor asignada',
    example: 'Reasignado a apoyo en salón por alta afluencia',
    maxLength: 255,
  })
  @IsOptional()
  @IsString({ message: 'Las notas deben ser una cadena de texto' })
  @MaxLength(255, { message: 'Las notas no pueden superar los 255 caracteres' })
  notasDesempeno?: string;
}
