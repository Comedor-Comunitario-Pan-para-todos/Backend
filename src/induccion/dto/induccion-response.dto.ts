import { ApiProperty } from '@nestjs/swagger';

export class ModuloInduccionDto {
  @ApiProperty({ example: 'higiene' })
  id: string;

  @ApiProperty({ example: 1 })
  orden: number;

  @ApiProperty({ example: 'Higiene antes de servir' })
  titulo: string;

  @ApiProperty({ example: 2 })
  minutosLectura: number;

  @ApiProperty({
    type: [String],
    example: [
      'Lávese las manos con agua y jabón por 40 segundos al llegar, después de ir al baño y cada vez que toque plata o el celular.',
      'Póngase gorro y delantal, y venga con zapatos cerrados.',
    ],
  })
  puntos: string[];
}

export class ProgresoInduccionDto {
  @ApiProperty({
    type: [String],
    example: ['higiene'],
    description: 'Lista de IDs de módulos marcados como leídos por el usuario en sesión',
  })
  modulosLeidos: string[];
}

export class GuiaInduccionResponseDto {
  @ApiProperty({ type: [ModuloInduccionDto] })
  modulos: ModuloInduccionDto[];

  @ApiProperty({ type: ProgresoInduccionDto })
  progreso: ProgresoInduccionDto;
}
