import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  Matches,
  Min,
} from 'class-validator';
import { FranjaHorariaEnum } from '../enums/franja-horaria.enum.js';

export class PublicarConvocatoriaDto {
  @ApiProperty({
    description: 'Fecha de la jornada comunitaria en formato AAAA-MM-DD',
    example: '2026-12-05',
  })
  @IsNotEmpty({ message: 'La fecha de la jornada es obligatoria' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'La fecha debe cumplir con el formato AAAA-MM-DD',
  })
  fecha: string;

  @ApiProperty({
    description: 'Franja horaria del turno operativo de voluntariado',
    enum: FranjaHorariaEnum,
    example: FranjaHorariaEnum.MEDIODIA_SERVICIO,
  })
  @IsEnum(FranjaHorariaEnum, {
    message:
      'La franja horaria debe ser MANANA_PREPARACION, MEDIODIA_SERVICIO o TARDE_CIERRE_LAVADO',
  })
  @IsNotEmpty({ message: 'La franja horaria es obligatoria' })
  franjaHoraria: FranjaHorariaEnum;

  @ApiProperty({
    description: 'Hora de inicio del turno en formato HH:mm (24h, hora Colombia)',
    example: '08:00',
  })
  @IsNotEmpty({ message: 'La hora de inicio es obligatoria' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'La hora de inicio debe cumplir con el formato HH:mm (24 horas)',
  })
  horaInicio: string;

  @ApiProperty({
    description: 'Hora de finalización del turno en formato HH:mm (24h, hora Colombia)',
    example: '11:00',
  })
  @IsNotEmpty({ message: 'La hora de fin es obligatoria' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'La hora de fin debe cumplir con el formato HH:mm (24 horas)',
  })
  horaFin: string;

  @ApiProperty({
    description: 'Cantidad total de voluntarios requeridos para la franja',
    example: 6,
    minimum: 1,
  })
  @IsInt({ message: 'Los cupos totales deben ser un número entero' })
  @Min(1, { message: 'Los cupos totales deben ser al menos 1' })
  @IsNotEmpty({ message: 'Los cupos totales son obligatorios' })
  cuposTotales: number;
}
