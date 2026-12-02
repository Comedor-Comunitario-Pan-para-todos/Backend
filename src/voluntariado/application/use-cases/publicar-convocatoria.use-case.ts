import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CONVOCATORIA_REPOSITORY_PORT,
  type ConvocatoriaRepositoryPort,
} from '../../domain/ports/convocatoria-repository.port.js';
import {
  USUARIO_REPOSITORY_PORT,
  type UsuarioRepositoryPort,
} from '../../../usuarios/domain/ports/usuario-repository.port.js';
import { ConvocatoriaTurnoModel } from '../../domain/models/convocatoria-turno.model.js';
import { EstadoConvocatoriaEnum } from '../../enums/estado-convocatoria.enum.js';
import { FranjaHorariaEnum } from '../../enums/franja-horaria.enum.js';
import { obtenerFechaHoyColombia } from '../../../turnos/utils/fecha-colombia.util.js';

export interface PublicarConvocatoriaInput {
  fecha: string;
  franjaHoraria: FranjaHorariaEnum;
  horaInicio: string;
  horaFin: string;
  cuposTotales: number;
  creadoPorUsuarioId: string;
}

@Injectable()
export class PublicarConvocatoriaUseCase {
  constructor(
    @Inject(CONVOCATORIA_REPOSITORY_PORT)
    private readonly convocatoriaRepo: ConvocatoriaRepositoryPort,
    @Inject(USUARIO_REPOSITORY_PORT)
    private readonly usuarioRepo: UsuarioRepositoryPort,
  ) {}

  async execute(input: PublicarConvocatoriaInput): Promise<ConvocatoriaTurnoModel> {
    const {
      fecha,
      franjaHoraria,
      horaInicio,
      horaFin,
      cuposTotales,
      creadoPorUsuarioId,
    } = input;

    // 1. Validar formato de fecha AAAA-MM-DD y rechazar fechas pasadas (hora Colombia)
    const regexFecha = /^\d{4}-\d{2}-\d{2}$/;
    if (!fecha || !regexFecha.test(fecha)) {
      throw new BadRequestException('La fecha debe tener un formato válido AAAA-MM-DD');
    }

    const hoyColombia = obtenerFechaHoyColombia();
    if (fecha < hoyColombia) {
      throw new BadRequestException(
        'No se pueden publicar convocatorias en fechas pasadas',
      );
    }

    // 2. Validar horas de inicio y fin (HH:mm en 24h)
    const regexHora = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!horaInicio || !regexHora.test(horaInicio)) {
      throw new BadRequestException(
        'La hora de inicio debe cumplir con el formato HH:mm (24 horas)',
      );
    }
    if (!horaFin || !regexHora.test(horaFin)) {
      throw new BadRequestException(
        'La hora de fin debe cumplir con el formato HH:mm (24 horas)',
      );
    }
    if (horaFin <= horaInicio) {
      throw new BadRequestException(
        'La hora de fin debe ser posterior a la hora de inicio',
      );
    }

    // 3. Validar cupos totales mayores a cero
    if (!cuposTotales || cuposTotales <= 0 || !Number.isInteger(cuposTotales)) {
      throw new BadRequestException('Los cupos totales deben ser un número entero mayor a 0');
    }

    // 4. Validar existencia y estado del usuario creador
    const usuario = await this.usuarioRepo.findById(creadoPorUsuarioId);
    if (!usuario) {
      throw new NotFoundException('El usuario que publica la convocatoria no existe');
    }
    if (!usuario.activo) {
      throw new BadRequestException('El usuario que publica la convocatoria se encuentra inactivo');
    }

    // 5. Restricción de unicidad: UNIQUE(fecha, franja_horaria)
    // Si existía una convocatoria CANCELADA en esa fecha y franja, se reutiliza la franja liberada
    const existente = await this.convocatoriaRepo.findByFechaAndFranja(
      fecha,
      franjaHoraria,
    );
    if (existente) {
      if (existente.estado !== EstadoConvocatoriaEnum.CANCELADA) {
        throw new ConflictException(
          `Ya existe una convocatoria registrada para la fecha ${fecha} y franja horaria ${franjaHoraria}`,
        );
      }

      return await this.convocatoriaRepo.update(existente.id, {
        horaInicio,
        horaFin,
        cuposTotales,
        cuposAsignados: 0,
        estado: EstadoConvocatoriaEnum.ABIERTA,
        creadoPorUsuarioId,
      });
    }

    // 6. Guardar convocatoria en estado inicial ABIERTA
    return await this.convocatoriaRepo.save({
      fecha,
      franjaHoraria,
      horaInicio,
      horaFin,
      cuposTotales,
      cuposAsignados: 0,
      estado: EstadoConvocatoriaEnum.ABIERTA,
      creadoPorUsuarioId,
    });
  }
}
