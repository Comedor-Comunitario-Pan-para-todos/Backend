import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TipoPesoDonacionEnum } from '../../../../domain/models/donacion.model.js';
import { UnidadMedidaInsumoEnum } from '../../../../../inventario/domain/models/lote-inventario.model.js';

@Entity('donaciones')
export class DonacionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 40 })
  codigoDonacion: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 36, nullable: true })
  ofertaId: string | null;

  @Index()
  @Column({ type: 'varchar', length: 36, nullable: true })
  donanteId: string | null;

  @Column({ length: 150 })
  nombreDonante: string;

  @Column({ length: 50, default: 'COMUNITARIO' })
  tipoDonante: string;

  @Column('decimal', { precision: 12, scale: 3 })
  pesoTotalKg: number;

  @Column({
    type: 'enum',
    enum: TipoPesoDonacionEnum,
    default: TipoPesoDonacionEnum.ESTIMADO,
  })
  tipoPeso: TipoPesoDonacionEnum;

  @Column({ length: 36 })
  registradaPorId: string;

  @Index()
  @Column({ type: 'datetime' })
  fechaRecepcion: Date;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @OneToMany(() => ItemDonacionEntity, (item) => item.donacion, {
    cascade: true,
    eager: true,
  })
  items: ItemDonacionEntity[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('items_donacion')
export class ItemDonacionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ length: 36 })
  donacionId: string;

  @ManyToOne(() => DonacionEntity, (donacion) => donacion.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'donacionId' })
  donacion: DonacionEntity;

  @Column({ length: 150 })
  nombreInsumo: string;

  @Column({ length: 80 })
  categoria: string;

  @Column('decimal', { precision: 12, scale: 3 })
  cantidadRecibida: number;

  @Column({
    type: 'enum',
    enum: UnidadMedidaInsumoEnum,
    default: UnidadMedidaInsumoEnum.KG,
  })
  unidadMedida: UnidadMedidaInsumoEnum;

  @Column('decimal', { precision: 12, scale: 3 })
  pesoKg: number;

  @Column({
    type: 'enum',
    enum: TipoPesoDonacionEnum,
    default: TipoPesoDonacionEnum.ESTIMADO,
  })
  tipoPeso: TipoPesoDonacionEnum;
}
