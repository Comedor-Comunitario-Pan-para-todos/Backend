import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UnidadMedidaInsumoEnum } from '../../../../domain/models/lote-inventario.model.js';

@Entity('movimientos_consumo_inventario')
export class MovimientoConsumoEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ length: 36 })
  loteId: string;

  @Column({ length: 150 })
  nombreInsumo: string;

  @Column({ length: 80 })
  categoria: string;

  @Column('decimal', { precision: 12, scale: 3 })
  cantidad: number;

  @Column({
    type: 'enum',
    enum: UnidadMedidaInsumoEnum,
    default: UnidadMedidaInsumoEnum.UNIDAD,
  })
  unidadMedida: UnidadMedidaInsumoEnum;

  @Column({ type: 'varchar', length: 255, nullable: true })
  motivo: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  registradoPorId: string | null;

  @Index()
  @Column({ type: 'datetime' })
  fechaConsumo: Date;

  @CreateDateColumn()
  createdAt: Date;
}
