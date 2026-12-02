import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { EstadoConvocatoriaEnum } from '../enums/estado-convocatoria.enum.js';
import { FranjaHorariaEnum } from '../enums/franja-horaria.enum.js';
import { Usuario } from '../../usuarios/entities/usuario.entity.js';
import { DisponibilidadVoluntario } from './disponibilidad-voluntario.entity.js';

@Entity('convocatorias_turnos')
@Unique(['fecha', 'franjaHoraria']) // Restricción crítica: no duplicar convocatorias para la misma franja y fecha
@Index(['fecha'])
export class ConvocatoriaTurno {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'date' })
  fecha: string; // Formato AAAA-MM-DD

  @Column({
    type: 'enum',
    enum: FranjaHorariaEnum,
  })
  franjaHoraria: FranjaHorariaEnum;

  @Column({ type: 'varchar', length: 5, default: '08:00' })
  horaInicio: string; // Formato HH:mm (24h)

  @Column({ type: 'varchar', length: 5, default: '12:00' })
  horaFin: string; // Formato HH:mm (24h)

  @Column({ type: 'int' })
  cuposTotales: number;

  @Column({ type: 'int', default: 0 })
  cuposAsignados: number;

  @Column({
    type: 'enum',
    enum: EstadoConvocatoriaEnum,
    default: EstadoConvocatoriaEnum.ABIERTA,
  })
  estado: EstadoConvocatoriaEnum;

  @Column({ type: 'varchar', length: 36 })
  creadoPorUsuarioId: string;

  @ManyToOne(() => Usuario, { eager: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'creadoPorUsuarioId' })
  creadoPorUsuario: Usuario;

  @OneToMany(
    () => DisponibilidadVoluntario,
    (disp) => disp.convocatoria,
  )
  disponibilidades: Relation<DisponibilidadVoluntario[]>;

  @CreateDateColumn()
  creadoEn: Date;

  @UpdateDateColumn()
  actualizadoEn: Date;
}
