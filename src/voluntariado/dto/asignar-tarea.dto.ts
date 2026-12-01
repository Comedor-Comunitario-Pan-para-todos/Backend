import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { EstacionTrabajoEnum } from '../enums/estacion-trabajo.enum.js';

export class AsignarTareaDto {
  @ApiProperty({
    description: 'Identificador único de la disponibilidad o postulación confirmada (UUID)',
    example: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
  })
  @IsUUID('all', { message: 'El identificador de disponibilidad debe ser un UUID válido' })
  @IsNotEmpty({ message: 'El identificador de disponibilidad es obligatorio' })
  disponibilidadId: string;

  @ApiProperty({
    description: 'Estación de trabajo asignada para el turno operativo',
    enum: EstacionTrabajoEnum,
    example: EstacionTrabajoEnum.CONTROL_REJA,
  })
  @IsEnum(EstacionTrabajoEnum, {
    message:
      'La estación de trabajo debe ser CONTROL_REJA, COCINA_PESAJE, SERVIR_SALON o LAVADO_MENAJE',
  })
  @IsNotEmpty({ message: 'La estación de trabajo es obligatoria' })
  estacionTrabajo: EstacionTrabajoEnum;

  @ApiPropertyOptional({
    description: 'Notas u orientaciones especiales para la labor asignada',
    example: 'Responsable de entrega de fichas de turno en puerta principal',
    maxLength: 255,
  })
  @IsOptional()
  @IsString({ message: 'Las notas deben ser una cadena de texto' })
  @MaxLength(255, { message: 'Las notas no pueden superar los 255 caracteres' })
  notasDesempeno?: string;
}
