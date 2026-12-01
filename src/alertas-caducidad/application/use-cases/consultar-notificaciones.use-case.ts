import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { NotificacionCaducidadModel } from '../../domain/models/notificacion-caducidad.model.js';
import {
  NOTIFICACION_CADUCIDAD_REPOSITORY_PORT,
  type FiltrosConsultaNotificaciones,
  type NotificacionCaducidadRepositoryPort,
  type ResultadoPaginadoNotificaciones,
} from '../../domain/ports/notificacion-caducidad-repository.port.js';

@Injectable()
export class ConsultarNotificacionesUseCase {
  constructor(
    @Inject(NOTIFICACION_CADUCIDAD_REPOSITORY_PORT)
    private readonly notificacionRepository: NotificacionCaducidadRepositoryPort,
  ) {}

  async consultar(
    filtros: FiltrosConsultaNotificaciones,
  ): Promise<ResultadoPaginadoNotificaciones<NotificacionCaducidadModel>> {
    return this.notificacionRepository.search(filtros);
  }

  async marcarComoLeida(id: string, usuarioId: string): Promise<NotificacionCaducidadModel> {
    const notificacion = await this.notificacionRepository.findById(id);
    if (!notificacion) {
      throw new NotFoundException(`No se encontró la notificación con ID "${id}"`);
    }

    notificacion.marcarComoLeida(usuarioId);
    return this.notificacionRepository.save(notificacion);
  }
}
