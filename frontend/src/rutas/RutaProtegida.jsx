import { Navigate, useLocation } from 'react-router-dom';
import { useAutenticacion } from '../hooks/useAutenticacion';

export default function RutaProtegida({ children, rol }) {
  const { token, usuario, cargando } = useAutenticacion();
  const ubicacion = useLocation();

  if (cargando) {
    return (
      <div className="contenedor estado" role="status" aria-live="polite">
        <p>Comprobando tu sesión…</p>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  }

  if (rol && usuario && usuario.rol !== rol) {
    const destinos = {
      admin: '/panel-admin',
      maestro: '/panel-maestro',
      alumno: '/panel-alumno',
    };
    return <Navigate to={destinos[usuario.rol] || '/panel-alumno'} replace />;
  }

  return children;
}
