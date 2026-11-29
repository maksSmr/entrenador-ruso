import { useCallback, useEffect, useState } from 'react';
import { useAutenticacion } from './useAutenticacion';
import { listarLecciones, listarMisCursos, listarTarjetas } from '../servicios/api';

/**
 * Reúne las tarjetas de todos los cursos del usuario, igual que Flashcards.
 * Sin sesión devuelve lista vacía: las páginas usan entonces sus ejemplos fijos.
 */
export default function useMaterialClase({
  limite = 60,
  mensajeError = 'No se pudo cargar el material de tus clases.',
} = {}) {
  const { token } = useAutenticacion();
  const [tarjetas, setTarjetas] = useState([]);
  const [cargando, setCargando] = useState(Boolean(token));
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    if (!token) {
      setTarjetas([]);
      setCargando(false);
      setError('');
      return;
    }

    setCargando(true);
    setError('');
    try {
      const cursos = await listarMisCursos(token);
      const listaCursos = Array.isArray(cursos) ? cursos : [];
      const porCurso = await Promise.all(
        listaCursos.map(async (curso) => {
          const id = curso.id || curso.curso_id;
          const lecciones = await listarLecciones(id, token).catch(() => []);
          const listaLecciones = Array.isArray(lecciones) ? lecciones : [];
          const grupos = await Promise.all(
            listaLecciones.map((leccion) =>
              listarTarjetas(leccion.id, token).catch(() => []),
            ),
          );
          return grupos.flat();
        }),
      );
      setTarjetas(porCurso.flat().slice(0, limite));
    } catch (errorApi) {
      setError(errorApi.message || mensajeError);
      setTarjetas([]);
    } finally {
      setCargando(false);
    }
  }, [token, limite, mensajeError]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return { tarjetas, cargando, error, recargar: cargar };
}
