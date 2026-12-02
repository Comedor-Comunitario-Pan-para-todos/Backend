import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  EstadoOfertaDonacionEnum,
  type ItemOfertaDonacionProps,
} from '../../../../domain/models/donacion.model.js';

@Entity('ofertas_donacion')
export class OfertaDonacionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 40 })
  codigoOferta: string;

  @Index()
  @Column({ type: 'varchar', length: 36, nullable: true })
  donanteId: string | null;

  @Column({ length: 150 })
  nombreDonante: string;

  @Column({ length: 50, default: 'COMUNITARIO' })
  tipoDonante: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  contactoDonante: string | null;

  @Index()
  @Column({
    type: 'enum',
    enum: EstadoOfertaDonacionEnum,
    default: EstadoOfertaDonacionEnum.PENDIENTE,
  })
  estado: EstadoOfertaDonacionEnum;

  @Column({ type: 'json' })
  items: ItemOfertaDonacionProps[];

  @Column({ type: 'text' })
  notificacionCoordinadora: string;

  @Column({ type: 'text', nullable: true })
  confirmacionDonante: string | null;

  @Column({ type: 'text', nullable: true })
  motivoRechazo: string | null;

  @Column({ default: false })
  capacidadVerificada: boolean;

  @Column({ type: 'varchar', length: 36, nullable: true })
  revisadaPorId: string | null;

  @Column({ type: 'datetime', nullable: true })
  revisadaEn: Date | null;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
