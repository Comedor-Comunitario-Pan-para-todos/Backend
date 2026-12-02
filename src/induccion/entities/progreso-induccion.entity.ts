import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

@Entity('progresos_induccion')
@Unique('ux_progreso_usuario_modulo', ['voluntarioUsuarioId', 'moduloId'])
@Index('ix_progreso_usuario', ['voluntarioUsuarioId'])
export class ProgresoInduccion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  voluntarioUsuarioId: string;

  @Column({ type: 'varchar', length: 64 })
  moduloId: string;

  @Column({ type: 'boolean', default: true })
  leido: boolean;

  @Column({ type: 'datetime', nullable: true })
  leidoEn: Date | null;

  @CreateDateColumn()
  creadoEn: Date;

  @UpdateDateColumn()
  actualizadoEn: Date;
}
