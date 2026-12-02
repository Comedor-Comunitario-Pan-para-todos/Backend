import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { EstadoDisponibilidadEnum } from '../enums/estado-disponibilidad.enum.js';
import { ConvocatoriaTurno } from './convocatoria-turno.entity.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';
import { AsignacionTarea } from './asignacion-tarea.entity.js';

@Entity('disponibilidades_voluntarios')
@Unique(['convocatoriaId', 'voluntarioUsuarioId']) // Restricción crítica: no duplicar postulación a la misma convocatoria
@Index(['convocatoriaId'])
@Index(['voluntarioUsuarioId'])
export class DisponibilidadVoluntario {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 36 })
  convocatoriaId: string;

  @ManyToOne(() => ConvocatoriaTurno, (conv) => conv.disponibilidades, {
    eager: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'convocatoriaId' })
  convocatoria: Relation<ConvocatoriaTurno>;

  @Column({ type: 'varchar', length: 36 })
  voluntarioUsuarioId: string;

  @ManyToOne(() => Usuario, { eager: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'voluntarioUsuarioId' })
  voluntario: Usuario;

  @Column({
    type: 'enum',
    enum: EstadoDisponibilidadEnum,
    default: EstadoDisponibilidadEnum.POSTULADO,
  })
  estado: EstadoDisponibilidadEnum;

  @Column({ type: 'varchar', length: 255, nullable: true })
  observaciones?: string | null;

  @OneToOne(() => AsignacionTarea, (asig) => asig.disponibilidad)
  asignacionTarea?: Relation<AsignacionTarea>;

  @CreateDateColumn()
  fechaRegistro: Date;

  @UpdateDateColumn()
  actualizadoEn: Date;
}
