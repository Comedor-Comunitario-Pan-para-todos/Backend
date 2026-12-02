import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoConvocatoriaEnum } from '../enums/estado-convocatoria.enum.js';
import { FranjaHorariaEnum } from '../enums/franja-horaria.enum.js';

export class UsuarioResumenDto {
  @ApiProperty({ example: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d' })
  id: string;

  @ApiProperty({ example: 'Lucía Méndez' })
  nombreCompleto: string;
}

export class ConvocatoriaResponseDto {
  @ApiProperty({ example: 'b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d' })
  id: string;

  @ApiProperty({ example: '2026-12-05' })
  fecha: string;

  @ApiProperty({ enum: FranjaHorariaEnum, example: FranjaHorariaEnum.MEDIODIA_SERVICIO })
  franjaHoraria: FranjaHorariaEnum;

  @ApiProperty({ example: '08:00' })
  horaInicio: string;

  @ApiProperty({ example: '11:00' })
  horaFin: string;

  @ApiProperty({ example: 6 })
  cuposTotales: number;

  @ApiProperty({ example: 2 })
  cuposAsignados: number;

  @ApiProperty({ enum: EstadoConvocatoriaEnum, example: EstadoConvocatoriaEnum.ABIERTA })
  estado: EstadoConvocatoriaEnum;

  @ApiProperty({ example: 'c1d2e3f4-a5b6-7c8d-9e0f-1a2b3c4d5e6f' })
  creadoPorUsuarioId: string;

  @ApiPropertyOptional({ type: () => UsuarioResumenDto })
  creadoPorUsuario?: UsuarioResumenDto;

  @ApiPropertyOptional()
  creadoEn?: Date;

  @ApiPropertyOptional()
  actualizadoEn?: Date;
}

export class MetaPaginacionDto {
  @ApiProperty({ example: 25 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 3 })
  totalPages: number;
}

export class RespuestaPaginadaConvocatoriasDto {
  @ApiProperty({ type: () => [ConvocatoriaResponseDto] })
  data: ConvocatoriaResponseDto[];

  @ApiProperty({ type: () => MetaPaginacionDto })
  meta: MetaPaginacionDto;
}
