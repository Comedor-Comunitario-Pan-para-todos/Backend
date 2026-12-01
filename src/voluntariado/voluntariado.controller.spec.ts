import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VoluntariadoController } from './voluntariado.controller.js';
import { PublicarConvocatoriaUseCase } from './application/use-cases/publicar-convocatoria.use-case.js';
import { ConsultarConvocatoriasUseCase } from './application/use-cases/consultar-convocatorias.use-case.js';
import { RegistrarDisponibilidadUseCase } from './application/use-cases/registrar-disponibilidad.use-case.js';
import { CancelarDisponibilidadUseCase } from './application/use-cases/cancelar-disponibilidad.use-case.js';
import { ConsultarDisponibilidadesUseCase } from './application/use-cases/consultar-disponibilidades.use-case.js';
import { AsignarTareaUseCase } from './application/use-cases/asignar-tarea.use-case.js';
import { ConsultarAsignacionesUseCase } from './application/use-cases/consultar-asignaciones.use-case.js';
import { MarcarAsistenciaUseCase } from './application/use-cases/marcar-asistencia.use-case.js';
import { FranjaHorariaEnum } from './enums/franja-horaria.enum.js';
import { EstadoConvocatoriaEnum } from './enums/estado-convocatoria.enum.js';
import { EstadoDisponibilidadEnum } from './enums/estado-disponibilidad.enum.js';
import { EstacionTrabajoEnum } from './enums/estacion-trabajo.enum.js';
import { RolEnum } from '../usuarios/enums/rol.enum.js';

describe('VoluntariadoController', () => {
  let controller: VoluntariadoController;
  let publicarUseCase: PublicarConvocatoriaUseCase;
  let consultarConvocatoriasUseCase: ConsultarConvocatoriasUseCase;
  let registrarDisponibilidadUseCase: RegistrarDisponibilidadUseCase;
  let cancelarDisponibilidadUseCase: CancelarDisponibilidadUseCase;
  let consultarDisponibilidadesUseCase: ConsultarDisponibilidadesUseCase;
  let asignarTareaUseCase: AsignarTareaUseCase;
  let consultarAsignacionesUseCase: ConsultarAsignacionesUseCase;
  let marcarAsistenciaUseCase: MarcarAsistenciaUseCase;

  beforeEach(() => {
    publicarUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'conv-1',
        fecha: '2026-12-05',
        franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
        cuposTotales: 6,
        cuposAsignados: 0,
        estado: EstadoConvocatoriaEnum.ABIERTA,
        creadoPorUsuarioId: 'coord-1',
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
      consultarConvocatoriasUseCase,
      registrarDisponibilidadUseCase,
      cancelarDisponibilidadUseCase,
      consultarDisponibilidadesUseCase,
      asignarTareaUseCase,
      consultarAsignacionesUseCase,
      marcarAsistenciaUseCase,
    );
  });

  it('publicarConvocatoria extrae el id de la coordinadora autenticada e invoca el caso de uso', async () => {
    const req = { user: { id: 'coord-1' } };
    const dto = {
      fecha: '2026-12-05',
      franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
      cuposTotales: 6,
    };

    const resultado = await controller.publicarConvocatoria(dto, req);

    expect(resultado).toBeDefined();
    expect(publicarUseCase.execute).toHaveBeenCalledWith({
      fecha: '2026-12-05',
      franjaHoraria: FranjaHorariaEnum.MEDIODIA_SERVICIO,
      cuposTotales: 6,
      creadoPorUsuarioId: 'coord-1',
    });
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
