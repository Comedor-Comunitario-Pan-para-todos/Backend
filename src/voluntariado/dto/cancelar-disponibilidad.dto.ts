import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CancelarDisponibilidadDto {
  @ApiProperty({
    description: 'Motivo obligatorio de la cancelación de disponibilidad (máximo 200 caracteres)',
    example: 'Ese día me cambiaron el turno en el trabajo.',
    maxLength: 200,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El motivo debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El motivo de cancelación es obligatorio' })
  @MaxLength(200, { message: 'El motivo no puede superar los 200 caracteres' })
  motivo: string;
}
