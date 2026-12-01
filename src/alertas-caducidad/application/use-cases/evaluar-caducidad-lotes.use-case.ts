import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { LoteInventarioModel } from '../../../inventario/domain/models/lote-inventario.model.js';
import {
  INVENTARIO_REPOSITORY_PORT,
  type InventarioRepositoryPort,
} from '../../../inventario/domain/ports/inventario-repository.port.js';
import {
  NotificacionCaducidadModel,
  TipoNotificacionCaducidadEnum,
} from '../../domain/models/notificacion-caducidad.model.js';
import {
  NOTIFICACION_CADUCIDAD_REPOSITORY_PORT,
  type NotificacionCaducidadRepositoryPort,
} from '../../domain/ports/notificacion-caducidad-repository.port.js';
import type { ResumenEvaluacionCaducidadDto } from '../../dto/notificacion-caducidad.dto.js';

const MS_POR_DIA = 24 * 60 * 60 * 1000;
export const DIAS_UMBRAL_CADUCIDAD_DEFECTO = 7;

@Injectable()
export class EvaluarCaducidadLotesUseCase {
  constructor(
    @Inject(INVENTARIO_REPOSITORY_PORT)
    private readonly inventarioRepository: InventarioRepositoryPort,
    @Inject(NOTIFICACION_CADUCIDAD_REPOSITORY_PORT)
    private readonly notificacionRepository: NotificacionCaducidadRepositoryPort,
  ) {}

  async execute(
    fechaReferencia: Date = new Date(),
    diasUmbral: number = DIAS_UMBRAL_CADUCIDAD_DEFECTO,
  ): Promise<ResumenEvaluacionCaducidadDto> {
    const lotes = await this.inventarioRepository.findLotesActivosParaEvaluacionCaducidad();

    let lotesBloqueados = 0;
    let alertasPreventivasGeneradas = 0;
    let alertasBloqueoGeneradas = 0;

    for (const lote of lotes) {
      if (lote.bloquearPorCaducidad(fechaReferencia)) {
        await this.inventarioRepository.save(lote);
        lotesBloqueados++;

        const creada = await this.crearNotificacionSiNoExiste(
          lote,
          TipoNotificacionCaducidadEnum.LOTE_BLOQUEADO,
          0,
          `El lote ${lote.codigoLote} (${lote.nombreInsumo}) alcanzó su fecha límite de caducidad y fue BLOQUEADO automáticamente. Se requiere revisión humana para decidir su descarte.`,
        );
        if (creada) alertasBloqueoGeneradas++;
        continue;
      }

      const diasRestantes = Math.ceil(
        (lote.fechaVencimiento.getTime() - fechaReferencia.getTime()) / MS_POR_DIA,
      );

      if (diasRestantes <= diasUmbral) {
        const creada = await this.crearNotificacionSiNoExiste(
          lote,
          TipoNotificacionCaducidadEnum.PROXIMO_A_VENCER,
          diasRestantes,
          `Alerta preventiva: el lote ${lote.codigoLote} (${lote.nombreInsumo}) vence en ${diasRestantes} día(s). Priorizar su uso (FEFO) o evaluar descarte.`,
        );
        if (creada) alertasPreventivasGeneradas++;
      }
    }

    return {
      lotesEvaluados: lotes.length,
      lotesBloqueados,
      alertasPreventivasGeneradas,
      alertasBloqueoGeneradas,
    };
  }

  private async crearNotificacionSiNoExiste(
    lote: LoteInventarioModel,
    tipo: TipoNotificacionCaducidadEnum,
    diasRestantes: number,
    mensaje: string,
  ): Promise<boolean> {
    const existe = await this.notificacionRepository.existePorLoteYTipo(lote.id, tipo);
    if (existe) {
      return false;
    }

    const notificacion = new NotificacionCaducidadModel(
      randomUUID(),
      lote.id,
      lote.codigoLote,
      lote.nombreInsumo,
      tipo,
      mensaje,
      lote.fechaVencimiento,
      diasRestantes,
      'COORDINADORA',
      false,
      null,
      null,
      new Date(),
      new Date(),
    );

    await this.notificacionRepository.save(notificacion);
    return true;
  }
}
