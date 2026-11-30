import { Injectable } from '@nestjs/common';
import { EmitirTurnoUseCase } from './application/use-cases/emitir-turno.use-case.js';
import { ConsultarTurnosUseCase } from './application/use-cases/consultar-turnos.use-case.js';
import { CambiarEstadoTurnoUseCase } from './application/use-cases/cambiar-estado-turno.use-case.js';
import { CreateTurnoDto } from './dto/create-turno.dto.js';
import { QueryTurnosDto } from './dto/query-turnos.dto.js';
import { CancelarTurnoDto } from './dto/cancelar-turno.dto.js';
import {
  TurnoResponseDto,
  mapearTurnoResponse,
} from './dto/turno-response.dto.js';
import { obtenerFechaHoyColombia } from './utils/fecha-colombia.util.js';

@Injectable()
export class TurnosService {
  constructor(
    private readonly emitirTurnoUseCase: EmitirTurnoUseCase,
    private readonly consultarTurnosUseCase: ConsultarTurnosUseCase,
    private readonly cambiarEstadoTurnoUseCase: CambiarEstadoTurnoUseCase,
  ) {}

  // 1. Emisión de nuevo turno diario consecutivo (RF-03, HU-26, HU-27)
  async emitirTurno(
    dto: CreateTurnoDto,
    emitidoPorUsuarioId: string,
  ): Promise<TurnoResponseDto> {
    const turno = await this.emitirTurnoUseCase.execute(
      dto.beneficiarioId,
      emitidoPorUsuarioId,
    );
    return mapearTurnoResponse(turno);
  }

  // 2. Consulta y filtrado de turnos de la fila para frontend (RF-03, docs/TURNOS.md)
  async findAll(query: QueryTurnosDto): Promise<TurnoResponseDto[]> {
    const fecha = query.fecha ?? obtenerFechaHoyColombia();
    const resultado = await this.consultarTurnosUseCase.listar({
      fecha,
      estado: query.estado,
      page: query.page ?? 1,
      limit: query.limit ?? 500,
    });
    return resultado.data.map((t) => mapearTurnoResponse(t));
  }

  // 3. Consultar turno por su ID
  async findOne(id: string): Promise<TurnoResponseDto> {
    const turno = await this.consultarTurnosUseCase.consultarPorId(id);
    return mapearTurnoResponse(turno);
  }

  // 4. Consultar si un beneficiario ya tiene turno expedido hoy
  async findHoyPorBeneficiario(
    beneficiarioId: string,
  ): Promise<TurnoResponseDto | null> {
    const turno =
      await this.consultarTurnosUseCase.consultarPorBeneficiarioHoy(
        beneficiarioId,
      );
    return turno ? mapearTurnoResponse(turno) : null;
  }

  // 5. Marcar turno como atendido (comensal pasa a mesa)
  async marcarAtendido(id: string): Promise<TurnoResponseDto> {
    const turno = await this.cambiarEstadoTurnoUseCase.marcarAtendido(id);
    return mapearTurnoResponse(turno);
  }

  // 6. Cancelar turno por retiro de fila o novedad
  async cancelar(
    id: string,
    dto?: CancelarTurnoDto,
  ): Promise<TurnoResponseDto> {
    const turno = await this.cambiarEstadoTurnoUseCase.cancelar(
      id,
      dto?.motivo,
    );
    return mapearTurnoResponse(turno);
  }
}
