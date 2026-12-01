export enum UnidadMedidaInsumoEnum {
  KG = 'KG',
  G = 'G',
  L = 'L',
  ML = 'ML',
  UNIDAD = 'UNIDAD',
}

export enum EstadoLoteEnum {
  DISPONIBLE = 'DISPONIBLE',
  AGOTADO = 'AGOTADO',
  VENCIDO = 'VENCIDO',
  BLOQUEADO = 'BLOQUEADO',
  DESCARTADO = 'DESCARTADO',
}

export class LoteInventarioModel {
  constructor(
    public readonly id: string,
    public readonly codigoLote: string,
    public readonly nombreInsumo: string,
    public readonly categoria: string,
    public readonly cantidadInicial: number,
    public cantidadActual: number,
    public readonly unidadMedida: UnidadMedidaInsumoEnum,
    public readonly fechaRecepcion: Date,
    public readonly fechaVencimiento: Date,
    public estado: EstadoLoteEnum,
    public readonly donacionOrigenId?: string | null,
    public readonly nombreDonante?: string | null,
    public readonly observaciones?: string | null,
    public readonly registradoPorId?: string,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date,
  ) {}

  public estaVencido(fechaReferencia: Date = new Date()): boolean {
    return this.fechaVencimiento.getTime() <= fechaReferencia.getTime();
  }

  public bloquearPorCaducidad(fechaReferencia: Date = new Date()): boolean {
    if (
      this.estado === EstadoLoteEnum.AGOTADO ||
      this.estado === EstadoLoteEnum.DESCARTADO ||
      this.estado === EstadoLoteEnum.BLOQUEADO
    ) {
      return false;
    }

    if (this.estaVencido(fechaReferencia)) {
      this.estado = EstadoLoteEnum.BLOQUEADO;
      return true;
    }

    return false;
  }

  public actualizarEstadoSegunStockYFecha(fechaReferencia: Date = new Date()): void {
    if (this.estado === EstadoLoteEnum.DESCARTADO) {
      return;
    }
    if (this.cantidadActual <= 0) {
      this.estado = EstadoLoteEnum.AGOTADO;
    } else if (this.estaVencido(fechaReferencia)) {
      this.estado = EstadoLoteEnum.BLOQUEADO;
    } else {
      this.estado = EstadoLoteEnum.DISPONIBLE;
    }
  }

  public descontarStock(cantidad: number): void {
    if (this.estado !== EstadoLoteEnum.DISPONIBLE) {
      throw new Error(`No se puede consumir stock de un lote en estado ${this.estado}`);
    }
    if (cantidad <= 0) {
      throw new Error('La cantidad a descontar debe ser mayor a cero');
    }
    if (cantidad > this.cantidadActual) {
      throw new Error(`Stock insuficiente. Disponible: ${this.cantidadActual}, solicitado: ${cantidad}`);
    }
    this.cantidadActual -= cantidad;
    this.actualizarEstadoSegunStockYFecha();
  }
}
