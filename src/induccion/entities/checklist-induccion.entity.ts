import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('checklists_induccion')
@Index('ix_checklist_induccion_orden', ['orden'])
export class ChecklistInduccion {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ type: 'int' })
  orden: number;

  @Column({ type: 'varchar', length: 150 })
  titulo: string;

  @Column({ type: 'int' })
  minutosLectura: number;

  @Column({ type: 'json' })
  puntos: string[];

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn()
  creadoEn: Date;

  @UpdateDateColumn()
  actualizadoEn: Date;
}
