import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { TurnoAtencion } from '../../turnos/entities/turno-atencion.entity.js';
import { EstadoTurnoEnum } from '../../turnos/enums/estado-turno.enum.js';
import { Beneficiario } from '../../beneficiarios/entities/beneficiario.entity.js';
import { FINALIDAD_REPORTE_ALCALDIA } from '../../consentimientos/domain/consentimiento.js';
import { consentimientoBeneficiarioSchema } from '../../consentimientos/infrastructure/consentimiento.schema.js';
import type {
  ExportacionesRepositorio,
  FilaBeneficiario,
  FiltrosExportacion,
} from '../domain/exportaciones.js';
import { logExportacionSchema } from './log-exportacion.schema.js';

@Injectable()
export class ExportacionesTypeOrmAdapter implements ExportacionesRepositorio {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  buscarBeneficiarios({ desde, hasta }: FiltrosExportacion) {
    const query = this.db
      .getRepository(Beneficiario)
      .createQueryBuilder('ficha');
    const consentimiento = query
      .subQuery()
      .select('1')
      .from(consentimientoBeneficiarioSchema, 'consentimiento')
      .where('consentimiento.beneficiarioId = ficha.id')
      .andWhere('consentimiento.finalidad = :finalidad')
      .andWhere(
        'consentimiento.aceptado = true AND consentimiento.revocadoEn IS NULL',
      );
    if (desde)
      consentimiento.andWhere('consentimiento.registradoEn >= :desde', {
        desde: new Date(desde + 'T00:00:00-05:00'),
      });
    if (hasta) {
      const fin = new Date(hasta + 'T00:00:00-05:00');
      fin.setUTCDate(fin.getUTCDate() + 1);
      consentimiento.andWhere('consentimiento.registradoEn < :fin', { fin });
    }
    return query
      .select('ficha.nombres', 'nombres')
      .addSelect('ficha.apellidos', 'apellidos')
      .where('EXISTS ' + consentimiento.getQuery())
      .setParameters({
        ...consentimiento.getParameters(),
        finalidad: FINALIDAD_REPORTE_ALCALDIA,
      })
      .orderBy('ficha.apellidos', 'ASC')
      .addOrderBy('ficha.nombres', 'ASC')
      .addOrderBy('ficha.id', 'ASC')
      .getRawMany<FilaBeneficiario>();
  }

  async consultarAsistencia({ desde, hasta }: FiltrosExportacion) {
    const visitas = this.db
      .getRepository(TurnoAtencion)
      .createQueryBuilder('turno')
      .select('turno.beneficiarioId', 'beneficiarioId')
      .addSelect('COUNT(*)', 'visitas')
      .where('turno.estado = :estado', { estado: EstadoTurnoEnum.ATENDIDO })
      .groupBy('turno.beneficiarioId');
    if (desde) visitas.andWhere('turno.fecha >= :desde', { desde });
    if (hasta) visitas.andWhere('turno.fecha <= :hasta', { hasta });

    const fichas = this.db
      .getRepository(Beneficiario)
      .createQueryBuilder('ficha');
    const autorizados = fichas
      .subQuery()
      .select('1')
      .from(consentimientoBeneficiarioSchema, 'permiso')
      .where('permiso.beneficiarioId = ficha.id')
      .andWhere('permiso.finalidad = :finalidad')
      .andWhere('permiso.aceptado = true AND permiso.revocadoEn IS NULL');
    const elegible = 'EXISTS ' + autorizados.getQuery();
    const asistencia = await fichas
      .innerJoin(
        '(' + visitas.getQuery() + ')',
        'asistencia',
        'asistencia.beneficiarioId = ficha.id',
      )
      .select('CASE WHEN ' + elegible + ' THEN ficha.nombres END', 'nombres')
      .addSelect(
        'CASE WHEN ' + elegible + ' THEN ficha.apellidos END',
        'apellidos',
      )
      .addSelect('asistencia.visitas', 'visitas')
      .setParameters({
        ...visitas.getParameters(),
        finalidad: FINALIDAD_REPORTE_ALCALDIA,
      })
      .orderBy('ficha.apellidos', 'ASC')
      .addOrderBy('ficha.nombres', 'ASC')
      .addOrderBy('ficha.id', 'ASC')
      .getRawMany<{
        nombres: string | null;
        apellidos: string | null;
        visitas: string | number;
      }>();
    const filas: FilaBeneficiario[] = [];
    for (const { nombres, apellidos, visitas: cantidad } of asistencia) {
      if (nombres !== null && apellidos !== null)
        filas.push({ nombres, apellidos, visitas: Number(cantidad) });
    }
    return { asistieron: asistencia.length, filas };
  }

  async auditar(usuarioId: string, total: number, filtros: FiltrosExportacion) {
    await this.db.manager.insert(logExportacionSchema, {
      id: randomUUID(),
      usuarioId,
      total,
      registradoEn: new Date(),
      desde: filtros.desde ?? null,
      hasta: filtros.hasta ?? null,
      responsabilidadAceptada: filtros.responsabilidadAceptada ?? null,
    });
  }
}
