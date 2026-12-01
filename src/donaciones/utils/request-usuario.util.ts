export interface RequestConUsuario {
  user?: {
    id?: string;
    sub?: string;
    rol?: string | { nombre?: string };
  };
}

export function extraerUsuarioId(req: RequestConUsuario): string {
  return req.user?.id ?? req.user?.sub ?? 'sistema';
}

export function extraerRolNombre(req: RequestConUsuario): string {
  const raw = req.user?.rol;
  if (typeof raw === 'string') return raw;
  if (raw && typeof raw === 'object' && typeof raw.nombre === 'string') {
    return raw.nombre;
  }
  return '';
}
