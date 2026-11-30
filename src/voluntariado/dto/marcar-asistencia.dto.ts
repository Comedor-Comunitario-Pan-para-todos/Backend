import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class MarcarAsistenciaDto {
  @ApiProperty({
    description: 'Confirmación de asistencia física del voluntario al puesto de trabajo',
    example: true,
  })
  @IsBoolean({ message: 'La asistencia confirmada debe ser un valor booleano' })
  @IsNotEmpty({ message: 'El estado de asistencia es obligatorio' })
  asistenciaConfirmada: boolean;

  @ApiPropertyOptional({
    description: 'Observaciones de desempeño o incidencias durante la jornada',
    example: 'Excelente puntualidad y trato con los comensales',
    maxLength: 255,
  })
  @IsOptional()
  @IsString({ message: 'Las notas de desempeño deben ser una cadena de texto' })
  @MaxLength(255, { message: 'Las notas no pueden superar los 255 caracteres' })
  notasDesempeno?: string;
}
