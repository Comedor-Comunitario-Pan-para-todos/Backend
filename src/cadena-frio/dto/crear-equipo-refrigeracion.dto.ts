import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import {
  TipoEquipoRefrigeracion,
  type DatosEquipoRefrigeracion,
} from '../domain/cadena-frio.js';

export class CrearEquipoRefrigeracionDto implements DatosEquipoRefrigeracion {
  @ApiProperty({ example: 'Nevera de cocina', minLength: 1, maxLength: 120 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  @ApiProperty({
    enum: TipoEquipoRefrigeracion,
    example: TipoEquipoRefrigeracion.NEVERA,
  })
  @IsEnum(TipoEquipoRefrigeracion)
  tipo: TipoEquipoRefrigeracion;
}
