import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  BENEFICIARIO_REPOSITORY_PORT,
  type BeneficiarioRepositoryPort,
} from '../../../beneficiarios/domain/ports/beneficiario-repository.port.js';
import { EstadoTurnoEnum } from '../../enums/estado-turno.enum.js';
import { TurnoModel } from '../../domain/models/turno.model.js';
import {
  TURNO_REPOSITORY_PORT,
  type TurnoRepositoryPort,
} from '../../domain/ports/turno-repository.port.js';
import {
  obtenerFechaHoyColombia,
  obtenerHoraActualColombia,
} from '../../utils/fecha-colombia.util.js';

@Injectable()
export class EmitirTurnoUseCase {
  private static readonly locks = new Map<string, Promise<void>>();

  constructor(
    @Inject(TURNO_REPOSITORY_PORT)
    private readonly turnoRepo: TurnoRepositoryPort,
    @Inject(BENEFICIARIO_REPOSITORY_PORT)
    private readonly beneficiarioRepo: BeneficiarioRepositoryPort,
  ) {}

  private async acquireLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = EmitirTurnoUseCase.locks.get(key) || Promise.resolve();
    let release: () => void;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    EmitirTurnoUseCase.locks.set(key, prev.then(() => current));

    try {
      await prev;
      return await fn();
    } finally {
      release!();
      if (EmitirTurnoUseCase.locks.get(key) === current) {
        EmitirTurnoUseCase.locks.delete(key);
      }
    }
  }

  async execute(beneficiarioId: string, emitidoPorUsuarioId: string): Promise<TurnoModel> {
    // 1. Validar que el beneficiario existe en el padrón central (HU-26 Criterio 1)
    const beneficiario = await this.beneficiarioRepo.findById(beneficiarioId);
    if (!beneficiario) {
      throw new NotFoundException(`El beneficiario con ID ${beneficiarioId} no existe en el padrón central`);
    }

    // 2. Obtener fecha y hora actual en zona horaria oficial Colombia (America/Bogota, UTC-5)
    const fecha = obtenerFechaHoyColombia();
    const horaLlegada = obtenerHoraActualColombia();

    // 3. Ejecución atómica y concurrente por fecha (Refs #32)
    return this.acquireLock(fecha, async () => {
      // 3.1. Validar si la jornada de hoy está habilitada/abierta (422)
      if (process.env.JORNADA_ABIERTA === 'false') {
        throw new UnprocessableEntityException('La jornada de hoy no está abierta');
      }

      // 3.2. Validar duplicidad en la misma jornada (HU-27 Criterios 1 y 2, 409)
      const turnoExistente = await this.turnoRepo.findByBeneficiarioYFecha(beneficiarioId, fecha);
      if (turnoExistente) {
        throw new ConflictException({
          statusCode: 409,
          message: `El beneficiario ya cuenta con el Turno #${turnoExistente.numeroTurno} asignado para la jornada de hoy`,
          error: 'Conflict',
          turnoExistente: {
            id: turnoExistente.id,
            numeroTurno: turnoExistente.numeroTurno,
            horaLlegada: turnoExistente.horaLlegada,
            estado: turnoExistente.estado,
            fecha: turnoExistente.fecha,
          },
        });
      }

      // 3.3. Calcular el consecutivo diario atómicamente (HU-26 Criterio 2)
      const numeroTurno = await this.turnoRepo.obtenerSiguienteNumeroTurno(fecha);

      // 3.4. Validar límite de raciones de la jornada (422)
      const maxRaciones = process.env.MAX_RACIONES_DIARIAS
        ? parseInt(process.env.MAX_RACIONES_DIARIAS, 10)
        : 150; // Capacidad diaria de raciones según SRS / RNF-14
      if (numeroTurno > maxRaciones) {
        throw new UnprocessableEntityException(
          'Ya se entregaron todas las raciones disponibles para la jornada de hoy',
        );
      }

      // 3.5. Asentar el turno en estado EN_ESPERA (HU-26 Criterio 3)
      const turnoGuardado = await this.turnoRepo.save({
        fecha,
        numeroTurno,
        beneficiarioId,
        emitidoPorUsuarioId,
        horaLlegada,
        estado: EstadoTurnoEnum.EN_ESPERA,
      });

      if (!turnoGuardado.beneficiario) {
        return new TurnoModel(
          turnoGuardado.id,
          turnoGuardado.fecha,
          turnoGuardado.numeroTurno,
          turnoGuardado.beneficiarioId,
          turnoGuardado.emitidoPorUsuarioId,
          turnoGuardado.horaLlegada,
          turnoGuardado.estado,
          turnoGuardado.horaAtencion,
          turnoGuardado.motivoCancelacion,
          turnoGuardado.createdAt,
          turnoGuardado.updatedAt,
          {
            id: beneficiario.id,
            nombres: beneficiario.nombres,
            apellidos: beneficiario.apellidos,
            numeroDocumento: beneficiario.numeroDocumento,
            tipoDocumento: beneficiario.tipoDocumento,
          },
          turnoGuardado.emitidoPor,
        );
      }

      return turnoGuardado;
    });
  }
}
