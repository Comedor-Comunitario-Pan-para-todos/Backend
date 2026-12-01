import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TipoNotificacionCaducidadEnum } from '../domain/models/notificacion-caducidad.model.js';

export class NotificacionCaducidadDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  loteId: string;

  @ApiProperty({ example: 'LOT-2026-ARRO-0001' })
  codigoLote: string;

  @ApiProperty({ example: 'Arroz Diana' })
  nombreInsumo: string;

  @ApiProperty({ enum: TipoNotificacionCaducidadEnum })
  tipo: TipoNotificacionCaducidadEnum;

  @ApiProperty({ example: 'El lote LOT-2026-ARRO-0001 (Arroz Diana) vence en 3 días.' })
  mensaje: string;

  @ApiProperty()
  fechaVencimiento: Date;

  @ApiProperty({ example: 3 })
  diasRestantes: number;

  @ApiProperty({ example: 'COORDINADORA' })
  rolDestino: string;

  @ApiProperty({ example: false })
  leida: boolean;

  @ApiPropertyOptional({ nullable: true })
  leidaPorId?: string | null;

  @ApiPropertyOptional({ nullable: true })
  leidaEn?: Date | null;

  @ApiPropertyOptional()
  createdAt?: Date;

  @ApiPropertyOptional()
  updatedAt?: Date;
}

export class RespuestaPaginadaNotificacionesDto {
  @ApiProperty({ type: [NotificacionCaducidadDto] })
  data: NotificacionCaducidadDto[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  totalPages: number;
}

export class ResumenEvaluacionCaducidadDto {
  @ApiProperty()
  lotesEvaluados: number;

  @ApiProperty()
  lotesBloqueados: number;

  @ApiProperty()
  alertasPreventivasGeneradas: number;

  @ApiProperty()
  alertasBloqueoGeneradas: number;
}
