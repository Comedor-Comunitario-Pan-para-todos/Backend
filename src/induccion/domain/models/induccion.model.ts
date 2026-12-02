export class ModuloInduccionModel {
  id: string;
  orden: number;
  titulo: string;
  minutosLectura: number;
  puntos: string[];
}

export class ProgresoInduccionModel {
  modulosLeidos: string[];
}

export class GuiaInduccionModel {
  modulos: ModuloInduccionModel[];
  progreso: ProgresoInduccionModel;
}
