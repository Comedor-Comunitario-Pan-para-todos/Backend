import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class RegistrarDisponibilidadDto {
  @ApiProperty({
    description: 'Identificador único de la convocatoria a postularse (UUID)',
    example: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
  })
  @IsUUID('all', { message: 'El identificador de convocatoria debe ser un UUID válido' })
  @IsNotEmpty({ message: 'El identificador de convocatoria es obligatorio' })
  convocatoriaId: string;

  @ApiPropertyOptional({
    description: 'Observaciones o restricciones horarias declaradas por el voluntario',
    example: 'Disponible hasta las 14:00 horas por compromiso académico',
    maxLength: 255,
  })
  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser texto' })
  @MaxLength(255, { message: 'Las observaciones no pueden superar los 255 caracteres' })
  observaciones?: string;
}
