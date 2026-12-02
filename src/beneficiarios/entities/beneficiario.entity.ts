import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
  type Relation,
} from 'typeorm';
import { NivelRegistroEnum } from '../enums/nivel-registro.enum.js';
import { Barrio } from './barrio.entity.js';

@Entity('beneficiarios')
export class Beneficiario {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: NivelRegistroEnum,
    default: NivelRegistroEnum.BASICO,
  })
  nivelRegistro: NivelRegistroEnum;

  @Column({ type: 'varchar', length: 20, nullable: true })
  tipoDocumento?: string | null; // CC, TI, RC, PPT

  @Column({ type: 'varchar', length: 50, unique: true, nullable: true })
  numeroDocumento?: string | null;

  @Index()
  @Column({ length: 100 })
  nombres: string;

  @Index()
  @Column({ length: 100 })
  apellidos: string;

  @Column({ type: 'date' })
  fechaNacimiento: string;

  @Column({ default: false })
  esMenorEdad: boolean;

  @Column({ type: 'varchar', length: 100, nullable: true })
  barrio?: string | null;

  @Index('idx_beneficiarios_barrio_id')
  @Column({ type: 'varchar', length: 36, nullable: true })
  barrioId?: string | null;

  @ManyToOne(() => Barrio, { eager: false, nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'barrioId' })
  barrioCatalogo?: Relation<Barrio> | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefono?: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  clasificacionSocioeconomica?: string | null; // Sisbén IV (A1-D21) o RUI

  @Column({ default: false })
  autorizaTratamientoDatos: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
