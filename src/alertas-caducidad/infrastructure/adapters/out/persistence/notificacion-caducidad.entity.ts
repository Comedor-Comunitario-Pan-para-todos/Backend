import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TipoNotificacionCaducidadEnum } from '../../../../domain/models/notificacion-caducidad.model.js';

@Entity('notificaciones_caducidad')
@Index('ux_notif_lote_tipo', ['loteId', 'tipo'], { unique: true })
export class NotificacionCaducidadEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ length: 36 })
  loteId: string;

  @Column({ length: 60 })
  codigoLote: string;

  @Column({ length: 150 })
  nombreInsumo: string;

  @Column({
    type: 'enum',
    enum: TipoNotificacionCaducidadEnum,
  })
  tipo: TipoNotificacionCaducidadEnum;

  @Column({ type: 'text' })
  mensaje: string;

  @Column({ type: 'datetime' })
  fechaVencimiento: Date;

  @Column({ type: 'int' })
  diasRestantes: number;

  @Column({ length: 40, default: 'COORDINADORA' })
  rolDestino: string;

  @Index()
  @Column({ default: false })
  leida: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true })
  leidaPorId: string | null;

  @Column({ type: 'datetime', nullable: true })
  leidaEn: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
