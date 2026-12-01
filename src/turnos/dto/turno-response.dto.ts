import { ApiProperty } from '@nestjs/swagger';
import { EstadoTurnoEnum } from '../enums/estado-turno.enum.js';
import { TurnoModel } from '../domain/models/turno.model.js';

export class BeneficiarioTurnoResumenDto {
  @ApiProperty({
    example: '0b7d5c1e-3f2a-4c8d-9e6f-1a2b3c4d5e6f',
    description: 'Identificador único del beneficiario',
  })
  id: string;

  @ApiProperty({
    example: 'Jorge Iván Cardona',
    description: 'Nombre completo del beneficiario para llamado en fila',
  })
  nombreCompleto: string;
}

export class TurnoResponseDto {
  @ApiProperty({
    example: '6f1c2a7e-0d4b-4a59-9b4e-2f7d1c3a8b90',
    description: 'Identificador único del turno (UUID)',
  })
  id: string;

  @ApiProperty({
    example: 42,
    description: 'Número consecutivo diario del turno',
  })
  numero: number;

  @ApiProperty({
    type: () => BeneficiarioTurnoResumenDto,
    description: 'Datos no sensibles del beneficiario (RNF-07)',
  })
  beneficiario: BeneficiarioTurnoResumenDto;

  @ApiProperty({
    example: '2026-11-24T16:58:00.000Z',
    description: 'Fecha y hora exacta de emisión en formato ISO 8601',
  })
  entregadoEn: string;

  @ApiProperty({
    enum: EstadoTurnoEnum,
    example: EstadoTurnoEnum.EN_ESPERA,
    description: 'Estado del turno en el ciclo de atención',
  })
  estado: EstadoTurnoEnum;
}

export function mapearTurnoResponse(turno: TurnoModel): TurnoResponseDto {
  const nombreCompleto = turno.beneficiario
    ? [turno.beneficiario.nombres, turno.beneficiario.apellidos]
        .filter(Boolean)
        .join(' ')
        .trim() || 'Beneficiario'
    : 'Beneficiario';

  const entregadoEn = turno.createdAt
    ? turno.createdAt.toISOString()
    : new Date(
        `${turno.fecha}T${turno.horaLlegada || '12:00:00'}.000Z`,
      ).toISOString();

  return {
    id: turno.id,
    numero: turno.numeroTurno,
    beneficiario: {
      id: turno.beneficiario?.id ?? turno.beneficiarioId,
      nombreCompleto,
    },
    entregadoEn,
    estado: turno.estado,
  };
}
