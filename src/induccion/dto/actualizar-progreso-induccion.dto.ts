import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDefined,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class ActualizarProgresoInduccionDto {
  @ApiProperty({
    description: 'Identificador estable del tema o módulo de inducción',
    example: 'trato-digno',
  })
  @IsString({ message: 'El módulo debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El módulo es requerido' })
  @MaxLength(64, { message: 'El identificador del módulo no puede superar 64 caracteres' })
  moduloId: string;

  @ApiProperty({
    description: 'Indica si el módulo quedó leído (true) o desmarcado (false)',
    example: true,
  })
  @IsDefined({ message: 'leido es obligatorio' })
  @IsBoolean({ message: 'leido debe ser verdadero o falso' })
  leido: boolean;
}
