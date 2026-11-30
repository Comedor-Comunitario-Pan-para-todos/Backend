import { Inject, Injectable } from '@nestjs/common';
import {
  DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT,
  type DisponibilidadFilterOptions,
  type DisponibilidadVoluntarioRepositoryPort,
} from '../../domain/ports/disponibilidad-voluntario-repository.port.js';
import { DisponibilidadVoluntarioModel } from '../../domain/models/disponibilidad-voluntario.model.js';

@Injectable()
export class ConsultarDisponibilidadesUseCase {
  constructor(
    @Inject(DISPONIBILIDAD_VOLUNTARIO_REPOSITORY_PORT)
    private readonly disponibilidadRepo: DisponibilidadVoluntarioRepositoryPort,
  ) {}

  async execute(
    options: DisponibilidadFilterOptions,
  ): Promise<DisponibilidadVoluntarioModel[]> {
    return await this.disponibilidadRepo.findAll(options);
  }
}
