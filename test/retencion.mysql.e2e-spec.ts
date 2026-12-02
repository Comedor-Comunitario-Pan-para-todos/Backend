import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  EstadoAutorizacionTutor,
  ParentescoTutor,
  TipoDocumentoTutor,
} from '../src/consentimientos/domain/autorizacion-tutor.js';
import { MetodoConsentimiento } from '../src/consentimientos/domain/consentimiento.js';
import { autorizacionTutorSchema } from '../src/consentimientos/infrastructure/autorizacion-tutor.schema.js';
import { consentimientoBeneficiarioSchema } from '../src/consentimientos/infrastructure/consentimiento.schema.js';
import { ExcepcionEntrega } from '../src/excepciones-entrega/entities/excepcion-entrega.entity.js';
import { TipoExcepcionEnum } from '../src/excepciones-entrega/enums/tipo-excepcion.enum.js';
import { AuditarBorradoRetencion1796300000000 } from '../src/retencion/infrastructure/migrations/1796300000000-auditar-borrado-retencion.js';
import { CrearRetencion1795627200000 } from '../src/retencion/infrastructure/migrations/1795627200000-crear-retencion.js';
import { AppModule } from '../src/app.module.js';
import { Beneficiario } from '../src/beneficiarios/entities/beneficiario.entity.js';
import { RetencionService } from '../src/retencion/application/retencion.service.js';
import { TurnoAtencion } from '../src/turnos/entities/turno-atencion.entity.js';
import { Rol } from '../src/usuarios/entities/rol.entity.js';
import { Usuario } from '../src/usuarios/entities/usuario.entity.js';
import { RolEnum } from '../src/usuarios/enums/rol.enum.js';

describe.skipIf(process.env.RF22_MYSQL_E2E !== '1')(
  'Retención (MariaDB y JWT)',
  () => {
    const database = 'rf22_test_' + randomUUID().replaceAll('-', '');
    let admin: DataSource | undefined;
    let creada = false;
    let app: INestApplication<App> | undefined;
    let db: DataSource;
    let http: ReturnType<typeof request>;
    let operador: Usuario;
    let auth: string;

    beforeAll(async () => {
      const host = process.env.DB_HOST || 'localhost';
      if (!['localhost', '127.0.0.1', '::1'].includes(host))
        throw new Error('RF22_MYSQL_E2E requiere una base local');
      admin = new DataSource({
        type: 'mysql',
        host,
        port: Number(process.env.DB_PORT || 3306),
        username: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
      });
      await admin.initialize();
      await admin.query('CREATE DATABASE ' + database);
      creada = true;
      vi.stubEnv('DB_NAME', database);
      app = await NestFactory.create<INestApplication<App>>(AppModule, {
        logger: false,
        abortOnError: false,
      });
      app.useGlobalPipes(
        new ValidationPipe({
          whitelist: true,
          forbidNonWhitelisted: true,
          transform: true,
        }),
      );
      await app.init();
      db = app.get(DataSource);
      http = request(app.getHttpServer());
      const rol = await db
        .getRepository(Rol)
        .findOneByOrFail({ nombre: RolEnum.COORDINADORA });
      operador = await db.getRepository(Usuario).save({
        email: 'rf22@example.test',
        nombreCompleto: 'Coordinadora RF22',
        password: 'fixture',
        rol,
      });
      auth =
        'Bearer ' +
        (await app
          .get(JwtService)
          .signAsync({ sub: operador.id, email: operador.email }));
    }, 20000);

    afterAll(async () => {
      try {
        await app?.close();
      } finally {
        try {
          if (creada) await admin?.query('DROP DATABASE ' + database);
        } finally {
          if (admin?.isInitialized) await admin.destroy();
          vi.unstubAllEnvs();
        }
      }
    }, 10000);

    it('publica el contrato y permite revertir la migración antes de guardar bitácora', async () => {
      const doc = SwaggerModule.createDocument(
        app!,
        new DocumentBuilder().addBearerAuth().build(),
      );
      expect(doc.paths['/retencion'].get?.responses).toHaveProperty('200');
      expect(doc.paths['/retencion'].put?.responses).toHaveProperty('403');
      expect(doc.components?.schemas?.PlazosRetencionDto).toMatchObject({
        required: expect.arrayContaining(['diasBasicos', 'diasSensibles']),
      });
      const runner = db.createQueryRunner();
      try {
        const auditoria = new AuditarBorradoRetencion1796300000000();
        await auditoria.down(runner);
        await new CrearRetencion1795627200000().down(runner);
        expect(await runner.hasTable('politica_retencion')).toBe(false);
        await new CrearRetencion1795627200000().up(runner);
        await auditoria.up(runner);
        expect(await runner.hasTable('retencion_pendiente_verificacion')).toBe(
          true,
        );
      } finally {
        await runner.release();
      }
      await app!.get(RetencionService).verificar();
      const eventos = await db.query('SELECT id FROM bitacora_retencion');
      expect(eventos).toEqual([]);
      await http
        .get('/retencion')
        .set('Authorization', auth)
        .expect(200, { politica: null, historial: [] });
    });

    it('actualiza con JWT y registra consultas y cambios con operador y valores', async () => {
      const inicio = performance.now();
      const primera = await http
        .put('/retencion')
        .set('Authorization', auth)
        .send({ diasBasicos: 60, diasSensibles: 30 })
        .expect(200);
      expect(performance.now() - inicio).toBeLessThan(2000);
      expect(primera.body).toMatchObject({
        diasBasicos: 60,
        diasSensibles: 30,
        actualizadaPorId: operador.id,
      });
      expect(primera.body).not.toHaveProperty('password');
      await http
        .put('/retencion')
        .set('Authorization', auth)
        .send({ diasBasicos: -1, diasSensibles: 4 })
        .expect(400);
      const intacta = await http
        .get('/retencion')
        .set('Authorization', auth)
        .expect(200);
      expect(intacta.body.politica).toEqual(primera.body);
      expect(intacta.body.historial).toHaveLength(1);
      await http
        .put('/retencion')
        .set('Authorization', auth)
        .send({ diasBasicos: 100, diasSensibles: 20 })
        .expect(200);
      const consulta = await http
        .get('/retencion')
        .set('Authorization', auth)
        .expect(200);
      expect(consulta.body.historial[0]).toMatchObject({
        evento: 'CAMBIO_POLITICA',
        operadorId: operador.id,
        anterior: { diasBasicos: 60, diasSensibles: 30 },
        vigente: { diasBasicos: 100, diasSensibles: 20 },
      });
      const lecturas = await db.query(
        'SELECT operadorId FROM bitacora_retencion WHERE evento = ?',
        ['CONSULTA'],
      );
      expect(lecturas).toEqual(
        Array.from({ length: 3 }, () => ({ operadorId: operador.id })),
      );
    });

    it('borra por plazos independientes, incluye desactivados y conserva fichas con actividad reciente', async () => {
      const dia = 86_400_000;
      const hoy = new Date();
      const beneficiarios = db.getRepository(Beneficiario);
      const ficha = {
        nombres: 'Prueba',
        apellidos: 'RF22',
        fechaNacimiento: '1990-01-01',
      };
      const antigua = new Date(hoy.getTime() - 130 * dia);
      const soloSensible = await beneficiarios.save({
        ...ficha,
        telefono: '1234567',
        updatedAt: new Date(hoy.getTime() - 40 * dia),
      });
      const soloBasico = await beneficiarios.save({
        ...ficha,
        updatedAt: antigua,
      });
      const desactivado = await beneficiarios.save({
        ...ficha,
        numeroDocumento: 'RF22-1',
        updatedAt: antigua,
        deletedAt: antigua,
      });
      const activo = await beneficiarios.save({
        ...ficha,
        numeroDocumento: 'RF22-2',
        updatedAt: antigua,
      });
      await db.getRepository(TurnoAtencion).save({
        beneficiarioId: activo.id,
        emitidoPorUsuarioId: operador.id,
        fecha: hoy.toISOString().slice(0, 10),
        horaLlegada: '11:00:00',
        numeroTurno: 1,
      });

      const turnoVencido = await db.getRepository(TurnoAtencion).save({
        beneficiarioId: desactivado.id,
        emitidoPorUsuarioId: operador.id,
        fecha: antigua.toISOString().slice(0, 10),
        horaLlegada: '11:00:00',
        numeroTurno: 1,
        updatedAt: antigua,
      });
      const excepcion = await db.getRepository(ExcepcionEntrega).save({
        turnoId: turnoVencido.id,
        autorizadoPorUsuarioId: operador.id,
        tipoExcepcion: TipoExcepcionEnum.RACION_EXTRA,
        justificacion: 'Prueba de retención',
        updatedAt: antigua,
      });
      const consentimientoId = randomUUID();
      const tutorId = randomUUID();
      await db.manager.insert(autorizacionTutorSchema, {
        id: tutorId,
        beneficiarioId: desactivado.id,
        nombreTutor: 'Tutor ficticio',
        tipoDocumentoTutor: TipoDocumentoTutor.CC,
        numeroDocumentoTutor: '111',
        parentesco: ParentescoTutor.PADRE,
        telefonoTutor: '1234567',
        estado: EstadoAutorizacionTutor.ACTIVA,
        aprobadaPorId: operador.id,
        fechaAprobacion: antigua,
        soporte: Buffer.from('%PDF-prueba'),
        soporteTipoMime: 'application/pdf',
        soporteTamanoBytes: 11,
      });
      await db.manager.insert(consentimientoBeneficiarioSchema, {
        id: consentimientoId,
        beneficiarioId: desactivado.id,
        finalidad: 'USO_IMAGEN',
        aceptado: true,
        versionTexto: 1,
        metodo: MetodoConsentimiento.FIRMA_SIMPLE,
        registradoPorId: operador.id,
        registradoEn: antigua,
        autorizacionTutorId: tutorId,
        activaImagen: true,
      });

      await app!.get(RetencionService).verificar(hoy);
      expect(
        await db.query('SELECT * FROM retencion_pendiente_verificacion'),
      ).toEqual([]);
      expect(await beneficiarios.count({ withDeleted: true })).toBe(2);
      expect(
        await beneficiarios.findOne({
          where: { id: soloBasico.id },
          withDeleted: true,
        }),
      ).toBeNull();
      expect(
        await beneficiarios.findOne({
          where: { id: desactivado.id },
          withDeleted: true,
        }),
      ).toBeNull();
      expect(
        await db.manager.findOneBy(TurnoAtencion, { id: turnoVencido.id }),
      ).toBeNull();
      expect(
        await db.manager.findOneBy(ExcepcionEntrega, { id: excepcion.id }),
      ).toBeNull();
      expect(
        await db.manager.findOneBy(consentimientoBeneficiarioSchema, {
          id: consentimientoId,
        }),
      ).toBeNull();
      expect(
        await db.manager.findOneBy(autorizacionTutorSchema, { id: tutorId }),
      ).toBeNull();
      expect(
        await beneficiarios.findOneByOrFail({ id: soloSensible.id }),
      ).toMatchObject({
        nombres: ficha.nombres,
        telefono: null,
        updatedAt: soloSensible.updatedAt,
      });
      expect(
        await beneficiarios.findOneByOrFail({ id: activo.id }),
      ).toMatchObject({
        numeroDocumento: 'RF22-2',
      });

      const consulta = await http
        .get('/retencion')
        .set('Authorization', auth)
        .expect(200);
      const verificacion = consulta.body.historial.find(
        ({ evento }: { evento: string }) => evento === 'VERIFICACION',
      );
      expect(verificacion).toMatchObject({
        basicosPendientes: 0,
        sensiblesPendientes: 0,
        fichasEliminadas: 2,
        fichasDepuradas: 1,
        operadorId: null,
      });
      expect(JSON.stringify(verificacion)).not.toContain(soloSensible.id);
      await app!.get(RetencionService).verificar(new Date(hoy.getTime() + 1));
      const repeticion = await http
        .get('/retencion')
        .set('Authorization', auth)
        .expect(200);
      expect(repeticion.body.historial[0]).toMatchObject({
        fichasEliminadas: 0,
        fichasDepuradas: 0,
      });
      await http
        .put('/retencion')
        .set('Authorization', auth)
        .send({ diasBasicos: 200, diasSensibles: 200 })
        .expect(200);
      expect(
        await db.query(
          'SELECT beneficiarioId FROM retencion_pendiente_verificacion',
        ),
      ).toEqual([]);
      await app!.get(RetencionService).verificar(hoy);
      expect(
        await db.query(
          'SELECT beneficiarioId FROM retencion_pendiente_verificacion',
        ),
      ).toEqual([]);
    });

    it('revierte la depuración y el borrado si falla la bitácora', async () => {
      const ahora = new Date();
      const dia = 86_400_000;
      const repo = db.getRepository(Beneficiario);
      const base = {
        nombres: 'Prueba',
        apellidos: 'Reversión',
        fechaNacimiento: '1990-01-01',
      };
      await http
        .put('/retencion')
        .set('Authorization', auth)
        .send({ diasBasicos: 100, diasSensibles: 20 })
        .expect(200);
      const depurable = await repo.save({
        ...base,
        telefono: '1234567',
        updatedAt: new Date(ahora.getTime() - 40 * dia),
      });
      const eliminable = await repo.save({
        ...base,
        updatedAt: new Date(ahora.getTime() - 130 * dia),
      });

      await db.query(
        "CREATE TRIGGER fallar_bitacora_rf22 BEFORE INSERT ON bitacora_retencion FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Falla de auditoría de prueba'",
      );
      try {
        await expect(
          app!.get(RetencionService).verificar(ahora),
        ).rejects.toThrow('Falla de auditoría de prueba');
      } finally {
        await db.query('DROP TRIGGER fallar_bitacora_rf22');
      }
      expect(await repo.findOneByOrFail({ id: depurable.id })).toMatchObject({
        telefono: '1234567',
      });
      expect(await repo.findOneBy({ id: eliminable.id })).not.toBeNull();
      expect(
        await db.query('SELECT * FROM retencion_pendiente_verificacion'),
      ).toEqual([]);
    });

    it('responde a 150 consultas auditadas por debajo de dos segundos cada una', async () => {
      for (let indice = 0; indice < 150; indice++) {
        const inicio = performance.now();
        await http.get('/retencion').set('Authorization', auth).expect(200);
        expect(performance.now() - inicio).toBeLessThan(2000);
      }
    }, 30000);
  },
);
