import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import {
  EstadoOfertaDonacionEnum,
  TipoPesoDonacionEnum,
} from '../domain/models/donacion.model.js';
import { UnidadMedidaInsumoEnum } from '../../inventario/domain/models/lote-inventario.model.js';

export class QueryOfertasDonacionDto {
  @ApiPropertyOptional({ enum: EstadoOfertaDonacionEnum })
  @IsEnum(EstadoOfertaDonacionEnum)
  @IsOptional()
  estado?: EstadoOfertaDonacionEnum;

  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 10;
}

export class QueryDonacionesDto {
  @ApiPropertyOptional({ enum: TipoPesoDonacionEnum })
  @IsEnum(TipoPesoDonacionEnum)
  @IsOptional()
  tipoPeso?: TipoPesoDonacionEnum;

  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 10;
}

export class ItemOfertaResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() nombreInsumo: string;
  @ApiProperty() categoria: string;
  @ApiProperty() cantidadEstimada: number;
  @ApiProperty({ enum: UnidadMedidaInsumoEnum }) unidadMedida: UnidadMedidaInsumoEnum;
}

export class OfertaDonacionResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() codigoOferta: string;
  @ApiPropertyOptional({ nullable: true }) donanteId?: string | null;
  @ApiProperty() nombreDonante: string;
  @ApiProperty() tipoDonante: string;
  @ApiPropertyOptional({ nullable: true }) contactoDonante?: string | null;
  @ApiProperty({ enum: EstadoOfertaDonacionEnum }) estado: EstadoOfertaDonacionEnum;
  @ApiProperty({ type: [ItemOfertaResponseDto] }) items: ItemOfertaResponseDto[];
  @ApiProperty() notificacionCoordinadora: string;
  @ApiPropertyOptional({ nullable: true }) confirmacionDonante?: string | null;
  @ApiPropertyOptional({ nullable: true }) motivoRechazo?: string | null;
  @ApiProperty() capacidadVerificada: boolean;
  @ApiPropertyOptional({ nullable: true }) revisadaPorId?: string | null;
  @ApiPropertyOptional({ nullable: true }) revisadaEn?: Date | null;
  @ApiPropertyOptional({ nullable: true }) observaciones?: string | null;
  @ApiPropertyOptional() createdAt?: Date;
  @ApiPropertyOptional() updatedAt?: Date;
}

export class RespuestaPaginadaOfertasDto {
  @ApiProperty({ type: [OfertaDonacionResponseDto] }) data: OfertaDonacionResponseDto[];
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() limit: number;
  @ApiProperty() totalPages: number;
}

export class ItemDonacionResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() donacionId: string;
  @ApiProperty() nombreInsumo: string;
  @ApiProperty() categoria: string;
  @ApiProperty() cantidadRecibida: number;
  @ApiProperty({ enum: UnidadMedidaInsumoEnum }) unidadMedida: UnidadMedidaInsumoEnum;
  @ApiProperty() pesoKg: number;
  @ApiProperty({ enum: TipoPesoDonacionEnum }) tipoPeso: TipoPesoDonacionEnum;
}

export class DonacionResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() codigoDonacion: string;
  @ApiPropertyOptional({ nullable: true }) ofertaId?: string | null;
  @ApiPropertyOptional({ nullable: true }) donanteId?: string | null;
  @ApiProperty() nombreDonante: string;
  @ApiProperty() tipoDonante: string;
  @ApiProperty() pesoTotalKg: number;
  @ApiProperty({ enum: TipoPesoDonacionEnum }) tipoPeso: TipoPesoDonacionEnum;
  @ApiProperty({ type: [ItemDonacionResponseDto] }) items: ItemDonacionResponseDto[];
  @ApiProperty() registradaPorId: string;
  @ApiProperty() fechaRecepcion: Date;
  @ApiPropertyOptional({ nullable: true }) observaciones?: string | null;
  @ApiPropertyOptional() createdAt?: Date;
  @ApiPropertyOptional() updatedAt?: Date;
}

export class RespuestaPaginadaDonacionesDto {
  @ApiProperty({ type: [DonacionResponseDto] }) data: DonacionResponseDto[];
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() limit: number;
  @ApiProperty() totalPages: number;
}
