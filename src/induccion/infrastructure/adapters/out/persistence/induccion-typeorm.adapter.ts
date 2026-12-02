import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ModuloInduccionModel } from '../../../../domain/models/induccion.model.js';
import { InduccionRepositoryPort } from '../../../../domain/ports/induccion-repository.port.js';
import { DEFAULT_MODULOS_INDUCCION } from '../../../../domain/seeds/induccion-default.seed.js';
import { ChecklistInduccion } from '../../../../entities/checklist-induccion.entity.js';
import { ProgresoInduccion } from '../../../../entities/progreso-induccion.entity.js';

@Injectable()
export class InduccionTypeOrmAdapter
  implements InduccionRepositoryPort, OnModuleInit
{
  constructor(
    @InjectRepository(ChecklistInduccion)
    private readonly checklistRepo: Repository<ChecklistInduccion>,
    @InjectRepository(ProgresoInduccion)
    private readonly progresoRepo: Repository<ProgresoInduccion>,
  ) {}

  async onModuleInit(): Promise<void> {
    const total = await this.checklistRepo.count();
    if (total === 0) {
      for (const modulo of DEFAULT_MODULOS_INDUCCION) {
        const existe = await this.checklistRepo.findOne({ where: { id: modulo.id } });
        if (!existe) {
          await this.checklistRepo.save(
            this.checklistRepo.create({
              id: modulo.id,
              orden: modulo.orden,
              titulo: modulo.titulo,
              minutosLectura: modulo.minutosLectura,
              puntos: [...modulo.puntos],
              activo: true,
            }),
          );
        }
      }
    }
  }

  private toModuloModel(entity: ChecklistInduccion): ModuloInduccionModel {
    const model = new ModuloInduccionModel();
    model.id = entity.id;
    model.orden = entity.orden;
    model.titulo = entity.titulo;
    model.minutosLectura = entity.minutosLectura;
    model.puntos = Array.isArray(entity.puntos) ? entity.puntos : [];
    return model;
  }

  async findAllModulosActivos(): Promise<ModuloInduccionModel[]> {
    const entities = await this.checklistRepo.find({
      where: { activo: true },
      order: { orden: 'ASC' },
    });
    return entities.map((e) => this.toModuloModel(e));
  }

  async findModuloActivoById(id: string): Promise<ModuloInduccionModel | null> {
    const entity = await this.checklistRepo.findOne({
      where: { id, activo: true },
    });
    return entity ? this.toModuloModel(entity) : null;
  }

  async findModulosLeidosByUsuario(usuarioId: string): Promise<string[]> {
    const registros = await this.progresoRepo
      .createQueryBuilder('progreso')
      .innerJoin(
        ChecklistInduccion,
        'checklist',
        'checklist.id = progreso.moduloId AND checklist.activo = :activo',
        { activo: true },
      )
      .where('progreso.voluntarioUsuarioId = :usuarioId', { usuarioId })
      .andWhere('progreso.leido = :leido', { leido: true })
      .orderBy('checklist.orden', 'ASC')
      .getMany();

    return registros.map((r) => r.moduloId);
  }

  async setProgresoModulo(
    usuarioId: string,
    moduloId: string,
    leido: boolean,
  ): Promise<string[]> {
    const existente = await this.progresoRepo.findOne({
      where: { voluntarioUsuarioId: usuarioId, moduloId },
    });

    if (existente) {
      existente.leido = leido;
      existente.leidoEn = leido ? new Date() : null;
      await this.progresoRepo.save(existente);
    } else if (leido) {
      await this.progresoRepo.save(
        this.progresoRepo.create({
          voluntarioUsuarioId: usuarioId,
          moduloId,
          leido: true,
          leidoEn: new Date(),
        }),
      );
    }

    return this.findModulosLeidosByUsuario(usuarioId);
  }
}
