import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { normalizarNombreBarrio } from '../domain/barrio.util.js';
import { CreateBeneficiarioDto } from './create-beneficiario.dto.js';

export class UpdateBeneficiarioDto extends PartialType(
  OmitType(CreateBeneficiarioDto, [
    'consentimiento',
    'autorizaTratamientoDatos',
    'barrio',
  ] as const),
) {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'El Jardín',
    description: 'Barrio de residencia (referencial, opcional y nullable)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === null) return null;
    if (typeof value !== 'string') return value;
    const limpio = normalizarNombreBarrio(value);
    return limpio === '' ? null : limpio;
  })
  @IsString()
  @MaxLength(100, { message: 'El barrio no puede superar 100 caracteres' })
  barrio?: string | null;
}
