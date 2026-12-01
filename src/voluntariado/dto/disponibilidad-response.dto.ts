import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EstadoDisponibilidadEnum } from '../enums/estado-disponibilidad.enum.js';
import { ConvocatoriaResponseDto, UsuarioResumenDto } from './convocatoria-response.dto.js';

export class DisponibilidadResponseDto {
  @ApiProperty({ example: 'f1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d' })
  id: string;

  @ApiProperty({ example: 'b1a2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d' })
  convocatoriaId: string;

  @ApiProperty({ example: 'd1e2f3a4-b5c6-7d8e-9f0a-1b2c3d4e5f6a' })
  voluntarioUsuarioId: string;

  @ApiProperty({
    enum: EstadoDisponibilidadEnum,
    example: EstadoDisponibilidadEnum.POSTULADO,
  })
  estado: EstadoDisponibilidadEnum;

  @ApiPropertyOptional({
    example: 'Disponible de 11:30 a 14:00',
    nullable: true,
  })
  observaciones?: string | null;

  @ApiPropertyOptional()
  fechaRegistro?: Date;

  @ApiPropertyOptional()
  actualizadoEn?: Date;

  @ApiPropertyOptional({ type: () => ConvocatoriaResponseDto })
  convocatoria?: ConvocatoriaResponseDto;

  @ApiPropertyOptional({ type: () => UsuarioResumenDto })
  voluntario?: UsuarioResumenDto;
}
