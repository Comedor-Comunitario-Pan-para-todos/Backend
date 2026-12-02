import { ValidationPipe } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VoluntariadoController } from './voluntariado.controller.js';
import { PublicarConvocatoriaUseCase } from './application/use-cases/publicar-convocatoria.use-case.js';
import { CancelarConvocatoriaUseCase } from './application/use-cases/cancelar-convocatoria.use-case.js';
import { ConsultarConvocatoriasUseCase } from './application/use-cases/consultar-convocatorias.use-case.js';
import { RegistrarDisponibilidadUseCase } from './application/use-cases/registrar-disponibilidad.use-case.js';
import { CancelarDisponibilidadUseCase } from './application/use-cases/cancelar-disponibilidad.use-case.js';
import { ConsultarDisponibilidadesUseCase } from './application/use-cases/consultar-disponibilidades.use-case.js';
import { AsignarTareaUseCase } from './application/use-cases/asignar-tarea.use-case.js';
import { ActualizarAsignacionUseCase } from './application/use-cases/actualizar-asignacion.use-case.js';
import { ConsultarAsignacionesUseCase } from './application/use-cases/consultar-asignaciones.use-case.js';
import { MarcarAsistenciaUseCase } from './application/use-cases/marcar-asistencia.use-case.js';
import { FranjaHorariaEnum } from './enums/franja-horaria.enum.js';
import { EstadoConvocatoriaEnum } from './enums/estado-convocatoria.enum.js';
import { EstadoDisponibilidadEnum } from './enums/estado-disponibilidad.enum.js';
import { EstacionTrabajoEnum } from './enums/estacion-trabajo.enum.js';
import { RolEnum } from '../usuarios/enums/rol.enum.js';
import { CancelarDisponibilidadDto } from './dto/cancelar-disponibilidad.dto.js';

describe('VoluntariadoController', () => {
  let controller: VoluntariadoController;
  let publicarUseCase: PublicarConvocatoriaUseCase;
  let cancelarConvocatoriaUseCase: CancelarConvocatoriaUseCase;
  let consultarConvocatoriasUseCase: ConsultarConvocatoriasUseCase;
  let registrarDisponibilidadUseCase: RegistrarDisponibilidadUseCase;
  let cancelarDisponibilidadUseCase: CancelarDisponibilidadUseCase;
  let consultarDisponibilidadesUseCase: ConsultarDisponibilidadesUseCase;
  let asignarTareaUseCase: AsignarTareaUseCase;
  let actualizarAsignacionUseCase: ActualizarAsignacionUseCase;
  let consultarAsignacionesUseCase: ConsultarAsignacionesUseCase;
  let marcarAsistenciaUseCase: MarcarAsistenciaUseCase;

  beforeEach(() => {
    publicarUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'conv-1',
        fecha: '2026-12-05',
        franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
        horaInicio: '11:00',
        horaFin: '14:00',
        cuposTotales: 6,
        cuposAsignados: 0,
        estado: EstadoConvocatoriaEnum.ABIERTA,
        creadoPorUsuarioId: 'coord-1',
      }),
    } as any;

    cancelarConvocatoriaUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'conv-1',
        estado: EstadoConvocatoriaEnum.CANCELADA,
        cuposAsignados: 0,
      }),
    } as any;

    consultarConvocatoriasUseCase = {
      execute: vi.fn().mockResolvedValue({
        data: [],
        meta: { total: 0, page: 1, limit: 10, totalPages: 1 },
      }),
      findById: vi.fn().mockResolvedValue({
        id: 'conv-1',
        fecha: '2026-12-05',
      }),
    } as any;

    registrarDisponibilidadUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'disp-1',
        convocatoriaId: 'conv-1',
        voluntarioUsuarioId: 'vol-1',
        estado: EstadoDisponibilidadEnum.POSTULADO,
      }),
    } as any;

    cancelarDisponibilidadUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'disp-1',
        estado: EstadoDisponibilidadEnum.CANCELADO,
      }),
    } as any;

    consultarDisponibilidadesUseCase = {
      execute: vi.fn().mockResolvedValue([]),
    } as any;

    asignarTareaUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'asig-1',
        disponibilidadId: 'disp-1',
        estacionTrabajo: EstacionTrabajoEnum.CONTROL_REJA,
        asistenciaConfirmada: false,
      }),
    } as any;

    actualizarAsignacionUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'asig-1',
        disponibilidadId: 'disp-1',
        estacionTrabajo: EstacionTrabajoEnum.SERVIR_SALON,
        asistenciaConfirmada: false,
      }),
    } as any;

    consultarAsignacionesUseCase = {
      execute: vi.fn().mockResolvedValue([]),
      findById: vi.fn().mockResolvedValue({
        id: 'asig-1',
        estacionTrabajo: EstacionTrabajoEnum.CONTROL_REJA,
      }),
    } as any;

    marcarAsistenciaUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'asig-1',
        asistenciaConfirmada: true,
      }),
    } as any;

    controller = new VoluntariadoController(
      publicarUseCase,
      cancelarConvocatoriaUseCase,
      consultarConvocatoriasUseCase,
      registrarDisponibilidadUseCase,
      cancelarDisponibilidadUseCase,
      consultarDisponibilidadesUseCase,
      asignarTareaUseCase,
      actualizarAsignacionUseCase,
      consultarAsignacionesUseCase,
      marcarAsistenciaUseCase,
    );
  });

  it('publicarConvocatoria extrae el id de la coordinadora autenticada e invoca el caso de uso', async () => {
    const req = { user: { id: 'coord-1' } };
    const dto = {
      fecha: '2026-12-05',
      franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
      horaInicio: '11:00',
      horaFin: '14:00',
      cuposTotales: 6,
    };

    const resultado = await controller.publicarConvocatoria(dto, req);

    expect(resultado).toBeDefined();
    expect(publicarUseCase.execute).toHaveBeenCalledWith({
      fecha: '2026-12-05',
      franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
      horaInicio: '11:00',
      horaFin: '14:00',
      cuposTotales: 6,
      creadoPorUsuarioId: 'coord-1',
    });
  });

  it('cancelarConvocatoria delega la cancelación atómica en el caso de uso', async () => {
    const res = await controller.cancelarConvocatoria('conv-1');

    expect(cancelarConvocatoriaUseCase.execute).toHaveBeenCalledWith('conv-1');
    expect(res.estado).toBe(EstadoConvocatoriaEnum.CANCELADA);
  });

  it('consultarConvocatorias pasa la query con paginación al caso de uso', async () => {
    const query = { page: 1, limit: 10, fecha: '2026-12-05' };
    const resultado = await controller.consultarConvocatorias(query);

    expect(resultado).toBeDefined();
    expect(consultarConvocatoriasUseCase.execute).toHaveBeenCalledWith(query);
  });

  it('obtenerConvocatoriaPorId invoca findById con el id provisto', async () => {
    const resultado = await controller.obtenerConvocatoriaPorId('conv-1');

    expect(resultado).toBeDefined();
    expect(consultarConvocatoriasUseCase.findById).toHaveBeenCalledWith('conv-1');
  });

  it('registrarDisponibilidad extrae el voluntario autenticado y registra la postulación', async () => {
    const req = { user: { id: 'vol-1' } };
    const dto = {
      convocatoriaId: 'conv-1',
      observaciones: 'Disponible para apoyo',
    };

    const resultado = await controller.registrarDisponibilidad(dto, req);

    expect(resultado).toBeDefined();
    expect(registrarDisponibilidadUseCase.execute).toHaveBeenCalledWith({
      convocatoriaId: 'conv-1',
      voluntarioUsuarioId: 'vol-1',
      observaciones: 'Disponible para apoyo',
    });
  });

  it('consultarDisponibilidades filtra por voluntario si el rol es VOLUNTARIO', async () => {
    const req = { user: { id: 'vol-1', rol: { nombre: RolEnum.VOLUNTARIO } } };
    await controller.consultarDisponibilidades('conv-1', req);

    expect(consultarDisponibilidadesUseCase.execute).toHaveBeenCalledWith({
      convocatoriaId: 'conv-1',
      voluntarioUsuarioId: 'vol-1',
    });
  });

  it('cancelarDisponibilidad extrae el usuario autenticado y cancela la postulación', async () => {
    const req = { user: { id: 'vol-1' } };
    const dto = { motivo: 'Problemas de salud' };

    const resultado = await controller.cancelarDisponibilidad('disp-1', dto, req);

    expect(resultado).toBeDefined();
    expect(cancelarDisponibilidadUseCase.execute).toHaveBeenCalledWith({
      disponibilidadId: 'disp-1',
      solicitanteUsuarioId: 'vol-1',
      motivo: 'Problemas de salud',
    });
  });

  it('CancelarDisponibilidadDto rechaza motivo vacío o mayor a 200 caracteres', async () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true });

    await expect(
      pipe.transform({ motivo: '   ' }, { type: 'body', metatype: CancelarDisponibilidadDto }),
    ).rejects.toThrow();

    await expect(
      pipe.transform(
        { motivo: 'X'.repeat(201) },
        { type: 'body', metatype: CancelarDisponibilidadDto },
      ),
    ).rejects.toThrow();
  });

  // Pruebas para RF-14: Asignación de Tareas
  it('asignarTarea extrae la coordinadora autenticada y delega al caso de uso', async () => {
    const req = { user: { id: 'coord-1' } };
    const dto = {
      disponibilidadId: 'disp-1',
      estacionTrabajo: EstacionTrabajoEnum.CONTROL_REJA,
      notasDesempeno: 'Control acceso',
    };

    const resultado = await controller.asignarTarea(dto, req);

    expect(resultado).toBeDefined();
    expect(asignarTareaUseCase.execute).toHaveBeenCalledWith({
      disponibilidadId: 'disp-1',
      estacionTrabajo: EstacionTrabajoEnum.CONTROL_REJA,
      notasDesempeno: 'Control acceso',
      coordinadoraUsuarioId: 'coord-1',
    });
  });

  it('actualizarAsignacion cambia la estación de trabajo delegando en el caso de uso', async () => {
    const req = { user: { id: 'coord-1' } };
    const dto = {
      estacionTrabajo: EstacionTrabajoEnum.SERVIR_SALON,
      notasDesempeno: 'Reasignación de puesto',
    };

    const resultado = await controller.actualizarAsignacion('asig-1', dto, req);

    expect(actualizarAsignacionUseCase.execute).toHaveBeenCalledWith({
      asignacionId: 'asig-1',
      estacionTrabajo: EstacionTrabajoEnum.SERVIR_SALON,
      notasDesempeno: 'Reasignación de puesto',
      coordinadoraUsuarioId: 'coord-1',
    });
    expect(resultado.estacionTrabajo).toBe(EstacionTrabajoEnum.SERVIR_SALON);
  });

  it('consultarAsignaciones filtra por voluntario propio si el rol es VOLUNTARIO', async () => {
    const req = { user: { id: 'vol-1', rol: { nombre: RolEnum.VOLUNTARIO } } };
    const query = { fecha: '2026-12-05' };

    await controller.consultarAsignaciones(query, req);

    expect(consultarAsignacionesUseCase.execute).toHaveBeenCalledWith({
      convocatoriaId: undefined,
      voluntarioUsuarioId: 'vol-1',
      fecha: '2026-12-05',
      estacionTrabajo: undefined,
      asistenciaConfirmada: undefined,
    });
  });

  it('obtenerAsignacionPorId invoca findById con el id provisto', async () => {
    const resultado = await controller.obtenerAsignacionPorId('asig-1');

    expect(resultado).toBeDefined();
    expect(consultarAsignacionesUseCase.findById).toHaveBeenCalledWith('asig-1');
  });

  it('marcarAsistencia invoca el caso de uso con el id del coordinador autenticado', async () => {
    const req = { user: { id: 'coord-1' } };
    const dto = { asistenciaConfirmada: true, notasDesempeno: 'Excelente' };

    const resultado = await controller.marcarAsistencia('asig-1', dto, req);

    expect(resultado).toBeDefined();
    expect(marcarAsistenciaUseCase.execute).toHaveBeenCalledWith({
      asignacionId: 'asig-1',
      asistenciaConfirmada: true,
      notasDesempeno: 'Excelente',
      usuarioCoordinadoraId: 'coord-1',
    });
  });
});
