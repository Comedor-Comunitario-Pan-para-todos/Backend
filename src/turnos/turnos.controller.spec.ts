import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TurnosController } from './turnos.controller.js';
import { TurnosService } from './turnos.service.js';
import { EstadoTurnoEnum } from './enums/estado-turno.enum.js';
import { TurnoResponseDto } from './dto/turno-response.dto.js';

describe('TurnosController (RF-03)', () => {
  let controller: TurnosController;
  let service: TurnosService;

  const mockResponseDto: TurnoResponseDto = {
    id: 'uuid-turno-1',
    numero: 1,
    beneficiario: {
      id: 'uuid-beneficiario-1',
      nombreCompleto: 'Ana Ríos',
    },
    entregadoEn: '2026-11-21T08:30:00.000Z',
    estado: EstadoTurnoEnum.EN_ESPERA,
  };

  const mockService = {
    emitirTurno: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    findHoyPorBeneficiario: vi.fn(),
    marcarAtendido: vi.fn(),
    cancelar: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    service = mockService as any;
    controller = new TurnosController(service);
  });

  it('debe emitir turno extrayendo el ID del usuario del token JWT y devolver TurnoResponseDto', async () => {
    mockService.emitirTurno.mockResolvedValue(mockResponseDto);

    const req = { user: { id: 'uuid-voluntario-1' } };
    const res = await controller.emitirTurno(
      { beneficiarioId: 'uuid-beneficiario-1' },
      req,
    );

    expect(res).toEqual(mockResponseDto);
    expect(mockService.emitirTurno).toHaveBeenCalledWith(
      { beneficiarioId: 'uuid-beneficiario-1' },
      'uuid-voluntario-1',
    );
  });

  it('debe consultar turnos en fila y devolver lista directa para el frontend', async () => {
    mockService.findAll.mockResolvedValue([mockResponseDto]);

    const res = await controller.findAll({ fecha: '2026-11-21' });
    expect(res).toEqual([mockResponseDto]);
    expect(mockService.findAll).toHaveBeenCalledWith({ fecha: '2026-11-21' });
  });

  it('debe consultar turno del día por beneficiario', async () => {
    mockService.findHoyPorBeneficiario.mockResolvedValue(null);

    const res = await controller.findHoyPorBeneficiario('uuid-beneficiario-1');
    expect(res).toBeNull();
    expect(mockService.findHoyPorBeneficiario).toHaveBeenCalledWith(
      'uuid-beneficiario-1',
    );
  });

  it('debe marcar turno como atendido', async () => {
    const turnoAtendido: TurnoResponseDto = {
      ...mockResponseDto,
      estado: EstadoTurnoEnum.ATENDIDO,
    };
    mockService.marcarAtendido.mockResolvedValue(turnoAtendido);

    const res = await controller.marcarAtendido('uuid-turno-1');
    expect(res.estado).toBe(EstadoTurnoEnum.ATENDIDO);
  });

  it('debe cancelar turno con motivo', async () => {
    const turnoCancelado: TurnoResponseDto = {
      ...mockResponseDto,
      estado: EstadoTurnoEnum.CANCELADO,
    };
    mockService.cancelar.mockResolvedValue(turnoCancelado);

    const res = await controller.cancelar('uuid-turno-1', {
      motivo: 'Desistió',
    });
    expect(res.estado).toBe(EstadoTurnoEnum.CANCELADO);
  });
});
