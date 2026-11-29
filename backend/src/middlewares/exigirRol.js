import { ErrorApi } from '../utilidades/errorApi.js';

// 403 = sí hay sesión, pero el rol no permite la acción.
// Acepta un rol suelto o una lista (útil para admin + maestro en la misma ruta).
export function exigirRol(rolPermitido) {
  const permitidos = Array.isArray(rolPermitido) ? rolPermitido : [rolPermitido];

  return (req, _res, next) => {
    if (!permitidos.includes(req.usuario?.rol)) {
      return next(
        new ErrorApi(403, `Se requiere el rol ${permitidos.join(' o ')}`, 'sin_permiso'),
      );
    }
    return next();
  };
}
