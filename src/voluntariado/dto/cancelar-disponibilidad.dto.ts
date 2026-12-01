import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelarDisponibilidadDto {
  @ApiPropertyOptional({
    description: 'Motivo de la cancelación de disponibilidad',
    example: 'Cita médica imprevista',
    maxLength: 255,
  })
  @IsOptional()
  @IsString({ message: 'El motivo debe ser una cadena de texto' })
  @MaxLength(255, { message: 'El motivo no puede superar los 255 caracteres' })
  motivo?: string;
}
