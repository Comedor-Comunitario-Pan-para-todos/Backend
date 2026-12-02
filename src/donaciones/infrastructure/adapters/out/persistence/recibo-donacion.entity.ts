import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  type ItemReciboDonacionProps,
  TipoPesoDonacionEnum,
} from '../../../../domain/models/donacion.model.js';

@Entity('recibos_donacion')
export class ReciboDonacionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 40 })
  codigoRecibo: string;

  @Index({ unique: true })
  @Column({ length: 36 })
  donacionId: string;

  @Column({ length: 40 })
  codigoDonacion: string;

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

  @Column({ type: 'datetime' })
  fechaRecepcion: Date;

  @Column({ type: 'json' })
  items: ItemReciboDonacionProps[];

  @Column({ type: 'json' })
  advertencias: string[];

  @Column({ default: false })
  tieneDatosIncompletos: boolean;

  @Column({ length: 36 })
  emitidoPorId: string;

  @Column({ type: 'datetime' })
  fechaEmision: Date;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
