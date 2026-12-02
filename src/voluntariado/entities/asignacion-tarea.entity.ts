import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { EstacionTrabajoEnum } from '../enums/estacion-trabajo.enum.js';
import { DisponibilidadVoluntario } from './disponibilidad-voluntario.entity.js';

@Entity('asignaciones_tareas')
export class AsignacionTarea {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 }) // Restricción única 1:1 garantizada por @OneToOne/@JoinColumn
  disponibilidadId: string;

  @OneToOne(() => DisponibilidadVoluntario, (disp) => disp.asignacionTarea, {
    eager: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'disponibilidadId' })
  disponibilidad: Relation<DisponibilidadVoluntario>;

  @Column({
    type: 'enum',
    enum: EstacionTrabajoEnum,
  })
  estacionTrabajo: EstacionTrabajoEnum;

  @Column({ type: 'boolean', default: false })
  asistenciaConfirmada: boolean;

  @Column({ type: 'boolean', default: false })
  checklistInduccionCompletado: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  notasDesempeno?: string | null;

  @CreateDateColumn()
  creadoEn: Date;

  @UpdateDateColumn()
  actualizadoEn: Date;
}
