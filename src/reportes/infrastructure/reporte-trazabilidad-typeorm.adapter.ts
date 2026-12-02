import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Descarte } from '../../descartes/infrastructure/adapters/out/persistence/descarte.entity.js';
import {
  DonacionEntity,
  ItemDonacionEntity,
} from '../../donaciones/infrastructure/adapters/out/persistence/donacion.entity.js';
import { MovimientoConsumoEntity } from '../../inventario/infrastructure/adapters/out/persistence/movimiento-consumo.entity.js';
import type {
  BalanceTrazabilidadPorUnidad,
  ConsultaTrazabilidadParams,
  ReporteTrazabilidad,
  ReporteTrazabilidadRepositorio,
} from '../domain/reporte-trazabilidad.js';

import { REPORTE_TRAZABILIDAD_SQL } from './reporte-trazabilidad.view.js';

@Injectable()
export class ReporteTrazabilidadTypeOrmAdapter
  implements ReporteTrazabilidadRepositorio, OnModuleInit
{
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async onModuleInit(): Promise<void> {
    // En bases nuevas, descartes se crea durante la sincronización de TypeORM.
    const vistas: unknown[] = await this.db.query(
      "SELECT 1 FROM INFORMATION_SCHEMA.VIEWS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reporte_trazabilidad'",
    );
    if (vistas.length === 0) {
      await this.db.query(
        'CREATE OR REPLACE VIEW reporte_trazabilidad AS ' +
          REPORTE_TRAZABILIDAD_SQL,
      );
    }
  }

  async consultarTrazabilidad(
    params: ConsultaTrazabilidadParams,
  ): Promise<ReporteTrazabilidad> {
    const inicioDia = params.periodo + '-01';
    const inicio = new Date(inicioDia + 'T00:00:00-05:00');
    const fin = new Date(inicio);
    fin.setUTCMonth(fin.getUTCMonth() + 1);

    return this.db.transaction(async (manager) => {
      const donacionesQb = manager
        .createQueryBuilder(DonacionEntity, 'donacion')
        .select('COUNT(*)', 'total')
        .addSelect('COALESCE(SUM(donacion.pesoTotalKg), 0)', 'pesoTotalKg')
        .where(
          'donacion.fechaRecepcion >= :inicio AND donacion.fechaRecepcion < :fin',
          { inicio, fin },
        );

      const itemsQb = manager
        .createQueryBuilder(ItemDonacionEntity, 'item')
        .innerJoin(DonacionEntity, 'donacion', 'donacion.id = item.donacionId')
        .select('item.unidadMedida', 'unidadMedida')
        .addSelect('COALESCE(SUM(item.cantidadRecibida), 0)', 'cantidad')
        .where(
          'donacion.fechaRecepcion >= :inicio AND donacion.fechaRecepcion < :fin',
          { inicio, fin },
        )
        .groupBy('item.unidadMedida');

      if (params.alcance === 'PROPIO_DONANTE') {
        donacionesQb.andWhere('donacion.donanteId = :usuarioId', {
          usuarioId: params.usuarioId,
        });
        itemsQb.andWhere('donacion.donanteId = :usuarioId', {
          usuarioId: params.usuarioId,
        });
      }

      const [donacionResumen, itemsRecibidos] = await Promise.all([
        donacionesQb.getRawOne<{ total: string; pesoTotalKg: string }>(),
        itemsQb.getRawMany<{ unidadMedida: string; cantidad: string }>(),
      ]);

      const mapaUnidades = new Map<string, BalanceTrazabilidadPorUnidad>();
      const obtenerOCrearUnidad = (
        unidad: string,
      ): BalanceTrazabilidadPorUnidad => {
        let actual = mapaUnidades.get(unidad);
        if (!actual) {
          actual = {
            unidadMedida: unidad,
            recibido: 0,
            usado: 0,
            descartado: 0,
          };
          mapaUnidades.set(unidad, actual);
        }
        return actual;
      };

      for (const item of itemsRecibidos) {
        if (item.unidadMedida) {
          obtenerOCrearUnidad(item.unidadMedida).recibido += Number(
            item.cantidad,
          );
        }
      }

      let totalMovimientosUso = 0;
      let totalDescartesRegistrados = 0;

      if (params.alcance === 'GLOBAL') {
        const unidadDescarteSql = `CASE UPPER(TRIM(descarte.unidadMedida))
          WHEN 'KG' THEN 'KG' WHEN 'G' THEN 'G' WHEN 'L' THEN 'L'
          WHEN 'ML' THEN 'ML' WHEN 'UNIDAD' THEN 'UNIDAD' WHEN 'UNIDADES' THEN 'UNIDAD'
          ELSE NULL END`;

        const [usados, descartes] = await Promise.all([
          manager
            .createQueryBuilder(MovimientoConsumoEntity, 'mov')
            .select('mov.unidadMedida', 'unidadMedida')
            .addSelect('COUNT(*)', 'total')
            .addSelect('COALESCE(SUM(mov.cantidad), 0)', 'cantidad')
            .where('mov.fechaConsumo >= :inicio AND mov.fechaConsumo < :fin', {
              inicio,
              fin,
            })
            .groupBy('mov.unidadMedida')
            .getRawMany<{
              unidadMedida: string;
              total: string;
              cantidad: string;
            }>(),
          manager
            .createQueryBuilder(Descarte, 'descarte')
            .select(unidadDescarteSql, 'unidadMedida')
            .addSelect('COUNT(*)', 'total')
            .addSelect('COALESCE(SUM(descarte.cantidad), 0)', 'cantidad')
            .where('descarte.fecha >= :inicio AND descarte.fecha < :fin', {
              inicio,
              fin,
            })
            .groupBy(unidadDescarteSql)
            .getRawMany<{
              unidadMedida: string | null;
              total: string;
              cantidad: string;
            }>(),
        ]);

        for (const mov of usados) {
          totalMovimientosUso += Number(mov.total);
          if (mov.unidadMedida) {
            obtenerOCrearUnidad(mov.unidadMedida).usado += Number(mov.cantidad);
          }
        }

        for (const desc of descartes) {
          totalDescartesRegistrados += Number(desc.total);
          if (desc.unidadMedida) {
            obtenerOCrearUnidad(desc.unidadMedida).descartado += Number(
              desc.cantidad,
            );
          }
        }
      }

      const resumenPorUnidad = Array.from(mapaUnidades.values()).sort((a, b) =>
        a.unidadMedida.localeCompare(b.unidadMedida),
      );

      return {
        periodo: params.periodo,
        alcance: params.alcance,
        totalDonacionesRecibidas: Number(donacionResumen?.total ?? 0),
        pesoTotalRecibidoKg: Number(donacionResumen?.pesoTotalKg ?? 0),
        totalMovimientosUso,
        totalDescartesRegistrados,
        resumenPorUnidad,
      };
    });
  }
}
