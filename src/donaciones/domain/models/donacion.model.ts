import { UnidadMedidaInsumoEnum } from '../../../inventario/domain/models/lote-inventario.model.js';

export enum EstadoOfertaDonacionEnum {
  PENDIENTE = 'PENDIENTE',
  ACEPTADA = 'ACEPTADA',
  RECHAZADA = 'RECHAZADA',
}

export enum TipoPesoDonacionEnum {
  ESTIMADO = 'ESTIMADO',
  MEDIDO = 'MEDIDO',
}

export interface ItemOfertaDonacionProps {
  id: string;
  nombreInsumo: string;
  categoria: string;
  cantidadEstimada: number;
  unidadMedida: UnidadMedidaInsumoEnum;
}

export class OfertaDonacionModel {
  constructor(
    public readonly id: string,
    public readonly codigoOferta: string,
    public readonly donanteId: string | null,
    public readonly nombreDonante: string,
    public readonly tipoDonante: string,
    public readonly contactoDonante: string | null,
    public estado: EstadoOfertaDonacionEnum,
    public readonly items: ItemOfertaDonacionProps[],
    public readonly notificacionCoordinadora: string,
    public confirmacionDonante: string | null = null,
    public motivoRechazo: string | null = null,
    public capacidadVerificada: boolean = false,
    public revisadaPorId: string | null = null,
    public revisadaEn: Date | null = null,
    public readonly observaciones?: string | null,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date,
  ) {}

  public aceptar(coordinadoraId: string, observacionCapacidad?: string): void {
    if (this.estado !== EstadoOfertaDonacionEnum.PENDIENTE) {
      throw new Error(`La oferta ya fue revisada en estado ${this.estado}`);
    }
    this.estado = EstadoOfertaDonacionEnum.ACEPTADA;
    this.capacidadVerificada = true;
    this.revisadaPorId = coordinadoraId;
    this.revisadaEn = new Date();
    const extra = observacionCapacidad ? ` (${observacionCapacidad})` : '';
    this.confirmacionDonante = `Su oferta de donación ${this.codigoOferta} ha sido ACEPTADA por la Coordinadora${extra}.`;
  }

  public rechazar(coordinadoraId: string, motivo: string): void {
    if (this.estado !== EstadoOfertaDonacionEnum.PENDIENTE) {
      throw new Error(`La oferta ya fue revisada en estado ${this.estado}`);
    }
    if (!motivo || !motivo.trim()) {
      throw new Error('Debe especificar un motivo para rechazar la oferta');
    }
    this.estado = EstadoOfertaDonacionEnum.RECHAZADA;
    this.motivoRechazo = motivo.trim();
    this.revisadaPorId = coordinadoraId;
    this.revisadaEn = new Date();
    this.confirmacionDonante = `Su oferta de donación ${this.codigoOferta} fue RECHAZADA. Motivo: ${this.motivoRechazo}.`;
  }
}

export class ItemDonacionModel {
  constructor(
    public readonly id: string,
    public readonly donacionId: string,
    public readonly nombreInsumo: string,
    public readonly categoria: string,
    public readonly cantidadRecibida: number,
    public readonly unidadMedida: UnidadMedidaInsumoEnum,
    public readonly pesoKg: number,
    public readonly tipoPeso: TipoPesoDonacionEnum,
  ) {}
}

export class DonacionModel {
  constructor(
    public readonly id: string,
    public readonly codigoDonacion: string,
    public readonly ofertaId: string | null,
    public readonly donanteId: string | null,
    public readonly nombreDonante: string,
    public readonly tipoDonante: string,
    public readonly pesoTotalKg: number,
    public readonly tipoPeso: TipoPesoDonacionEnum,
    public readonly items: ItemDonacionModel[],
    public readonly registradaPorId: string,
    public readonly fechaRecepcion: Date,
    public readonly observaciones?: string | null,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date,
  ) {}
}
