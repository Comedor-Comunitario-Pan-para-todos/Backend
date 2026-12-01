export enum TipoNotificacionCaducidadEnum {
  PROXIMO_A_VENCER = 'PROXIMO_A_VENCER',
  LOTE_BLOQUEADO = 'LOTE_BLOQUEADO',
}

export class NotificacionCaducidadModel {
  constructor(
    public readonly id: string,
    public readonly loteId: string,
    public readonly codigoLote: string,
    public readonly nombreInsumo: string,
    public readonly tipo: TipoNotificacionCaducidadEnum,
    public readonly mensaje: string,
    public readonly fechaVencimiento: Date,
    public readonly diasRestantes: number,
    public readonly rolDestino: string = 'COORDINADORA',
    public leida: boolean = false,
    public leidaPorId?: string | null,
    public leidaEn?: Date | null,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date,
  ) {}

  public marcarComoLeida(usuarioId: string, fecha: Date = new Date()): void {
    if (!this.leida) {
      this.leida = true;
      this.leidaPorId = usuarioId;
      this.leidaEn = fecha;
    }
  }
}
