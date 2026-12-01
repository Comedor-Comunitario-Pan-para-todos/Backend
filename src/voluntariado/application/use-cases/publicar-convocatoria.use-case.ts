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

export interface PublicarConvocatoriaInput {
  fecha: string;
  franjaHoraria: FranjaHorariaEnum;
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
    const { fecha, franjaHoraria, cuposTotales, creadoPorUsuarioId } = input;

    // 1. Validar formato de fecha AAAA-MM-DD
    const regexFecha = /^\d{4}-\d{2}-\d{2}$/;
    if (!fecha || !regexFecha.test(fecha)) {
      throw new BadRequestException('La fecha debe tener un formato válido AAAA-MM-DD');
    }

    // 2. Validar cupos totales mayores a cero
    if (!cuposTotales || cuposTotales <= 0 || !Number.isInteger(cuposTotales)) {
      throw new BadRequestException('Los cupos totales deben ser un número entero mayor a 0');
    }

    // 3. Validar existencia y estado del usuario creador
    const usuario = await this.usuarioRepo.findById(creadoPorUsuarioId);
    if (!usuario) {
      throw new NotFoundException('El usuario que publica la convocatoria no existe');
    }
    if (!usuario.activo) {
      throw new BadRequestException('El usuario que publica la convocatoria se encuentra inactivo');
    }

    // 4. Restricción de unicidad: UNIQUE(fecha, franja_horaria)
    const existente = await this.convocatoriaRepo.findByFechaAndFranja(
      fecha,
      franjaHoraria,
    );
    if (existente) {
      throw new ConflictException(
        `Ya existe una convocatoria registrada para la fecha ${fecha} y franja horaria ${franjaHoraria}`,
      );
    }

    // 5. Guardar convocatoria en estado inicial ABIERTA
    return await this.convocatoriaRepo.save({
      fecha,
      franjaHoraria,
      cuposTotales,
      cuposAsignados: 0,
      estado: EstadoConvocatoriaEnum.ABIERTA,
      creadoPorUsuarioId,
    });
  }
}
