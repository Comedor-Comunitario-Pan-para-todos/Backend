import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { UnidadMedidaInsumoEnum } from '../../inventario/domain/models/lote-inventario.model.js';
import { TipoPesoDonacionEnum } from '../domain/models/donacion.model.js';

export class ItemOfertaDonacionDto {
  @ApiProperty({ description: 'Nombre del alimento o insumo ofrecido', example: 'Arroz blanco' })
  @IsString()
  @IsNotEmpty()
  nombreInsumo: string;

  @ApiProperty({ description: 'Categoría del insumo', example: 'Granos y Cereales' })
  @IsString()
  @IsNotEmpty()
  categoria: string;

  @ApiProperty({ description: 'Cantidad estimada ofrecida', example: 40 })
  @IsNumber()
  @IsPositive()
  cantidadEstimada: number;

  @ApiProperty({ enum: UnidadMedidaInsumoEnum, example: UnidadMedidaInsumoEnum.KG })
  @IsEnum(UnidadMedidaInsumoEnum)
  @IsNotEmpty()
  unidadMedida: UnidadMedidaInsumoEnum;
}

export class CrearOfertaDonacionDto {
  @ApiProperty({ description: 'Nombre o razón social del donante', example: 'Supermercados El Jardín' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  nombreDonante: string;

  @ApiPropertyOptional({
    description: 'Tipo de donante (CORPORATIVO / COMUNITARIO)',
    example: 'CORPORATIVO',
    default: 'COMUNITARIO',
  })
  @IsString()
  @IsOptional()
  tipoDonante?: string = 'COMUNITARIO';

  @ApiPropertyOptional({ description: 'Teléfono o correo de contacto', example: '3001234567' })
  @IsString()
  @IsOptional()
  contactoDonante?: string;

  @ApiProperty({ type: [ItemOfertaDonacionDto], description: 'Lista de ítems incluidos en la oferta' })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemOfertaDonacionDto)
  items: ItemOfertaDonacionDto[];

  @ApiPropertyOptional({ description: 'Observaciones adicionales de entrega o logística' })
  @IsString()
  @IsOptional()
  observaciones?: string;
}

export class AceptarOfertaDonacionDto {
  @ApiPropertyOptional({
    description: 'Nota sobre verificación de capacidad en bodega',
    example: 'Espacio verificado en estantería de secos',
  })
  @IsString()
  @IsOptional()
  observacionCapacidad?: string;
}

export class RechazarOfertaDonacionDto {
  @ApiProperty({
    description: 'Motivo por el cual se rechaza la oferta',
    example: 'Capacidad de refrigeración al máximo esta semana',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  motivo: string;
}

export class ItemDonacionRecibidaDto {
  @ApiProperty({ description: 'Nombre del alimento o insumo recibido', example: 'Arroz blanco' })
  @IsString()
  @IsNotEmpty()
  nombreInsumo: string;

  @ApiProperty({ description: 'Categoría del insumo', example: 'Granos y Cereales' })
  @IsString()
  @IsNotEmpty()
  categoria: string;

  @ApiProperty({ description: 'Cantidad recibida', example: 38.5 })
  @IsNumber()
  @IsPositive()
  cantidadRecibida: number;

  @ApiProperty({ enum: UnidadMedidaInsumoEnum, example: UnidadMedidaInsumoEnum.KG })
  @IsEnum(UnidadMedidaInsumoEnum)
  @IsNotEmpty()
  unidadMedida: UnidadMedidaInsumoEnum;

  @ApiProperty({ description: 'Peso en kilogramos del ítem', example: 38.5 })
  @IsNumber()
  @IsPositive()
  pesoKg: number;

  @ApiProperty({
    description: 'Indica si el peso fue medido con báscula o estimado manualmente',
    enum: TipoPesoDonacionEnum,
    example: TipoPesoDonacionEnum.ESTIMADO,
  })
  @IsEnum(TipoPesoDonacionEnum)
  @IsNotEmpty()
  tipoPeso: TipoPesoDonacionEnum;
}

export class CrearDonacionDto {
  @ApiPropertyOptional({
    description: 'UUID de la oferta aceptada previa (si la donación proviene de una oferta)',
  })
  @IsUUID()
  @IsOptional()
  ofertaId?: string;

  @ApiPropertyOptional({ description: 'ID del usuario donante si aplica' })
  @IsString()
  @IsOptional()
  donanteId?: string;

  @ApiProperty({ description: 'Nombre del donante', example: 'Supermercados El Jardín' })
  @IsString()
  @IsNotEmpty()
  nombreDonante: string;

  @ApiPropertyOptional({ description: 'Tipo de donante', example: 'CORPORATIVO', default: 'COMUNITARIO' })
  @IsString()
  @IsOptional()
  tipoDonante?: string = 'COMUNITARIO';

  @ApiProperty({ description: 'Peso final total de la donación en kilogramos', example: 38.5 })
  @IsNumber()
  @IsPositive()
  pesoTotalKg: number;

  @ApiProperty({
    description: 'Indica si el peso final fue estimado o medido',
    enum: TipoPesoDonacionEnum,
    example: TipoPesoDonacionEnum.ESTIMADO,
  })
  @IsEnum(TipoPesoDonacionEnum)
  @IsNotEmpty()
  tipoPeso: TipoPesoDonacionEnum;

  @ApiPropertyOptional({ description: 'Fecha de recepción de la donación' })
  @Type(() => Date)
  @IsDate()
  @IsOptional()
  fechaRecepcion?: Date;

  @ApiProperty({ type: [ItemDonacionRecibidaDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemDonacionRecibidaDto)
  items: ItemDonacionRecibidaDto[];

  @ApiPropertyOptional({ description: 'Observaciones al recibir la donación' })
  @IsString()
  @IsOptional()
  observaciones?: string;
}

export class GenerarReciboDonacionDto {
  @ApiPropertyOptional({
    description: 'Observaciones adicionales para incluir en el recibo o certificado',
    example: 'Entregado en jornada matutina sin novedades de empaque.',
  })
  @IsString()
  @IsOptional()
  observaciones?: string;
}
