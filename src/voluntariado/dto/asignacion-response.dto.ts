import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstacionTrabajoEnum } from '../enums/estacion-trabajo.enum.js';
import { DisponibilidadResponseDto } from './disponibilidad-response.dto.js';

export class AsignacionResponseDto {
  @ApiProperty({ example: 'c1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d' })
  id: string;

  @ApiProperty({ example: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d' })
  disponibilidadId: string;

  @ApiProperty({
    enum: EstacionTrabajoEnum,
    example: EstacionTrabajoEnum.CONTROL_REJA,
  })
  estacionTrabajo: EstacionTrabajoEnum;

  @ApiProperty({ example: false })
  asistenciaConfirmada: boolean;

  @ApiProperty({ example: false })
  checklistInduccionCompletado: boolean;

  @ApiPropertyOptional({
    example: 'Control de fila en acceso principal',
    nullable: true,
  })
  notasDesempeno?: string | null;

  @ApiPropertyOptional()
  creadoEn?: Date;

  @ApiPropertyOptional()
  actualizadoEn?: Date;

  @ApiPropertyOptional({ type: () => DisponibilidadResponseDto })
  disponibilidad?: DisponibilidadResponseDto;
}
