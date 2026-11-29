import { useCallback, useEffect, useState } from 'react';
import DocumentoTitulo from '../atomos/DocumentoTitulo';
import Insignia from '../atomos/Insignia';
import { EstadoCarga, EstadoError, EstadoVacio } from '../moleculas/Estado';
import { useAutenticacion } from '../hooks/useAutenticacion';
import { panelAdmin } from '../servicios/api';

const METRICAS = [
  ['usuarios', 'Usuarios'],
  ['maestros', 'Maestros'],
  ['alumnos', 'Alumnos'],
  ['cursos', 'Cursos'],
  ['lecciones', 'Lecciones'],
  ['tarjetas', 'Tarjetas'],
  ['planes_pro', 'Planes Pro'],
  ['respuestas_repaso', 'Respuestas de repaso'],
  ['resultados_quiz', 'Quizzes realizados'],
];

/** Vista de solo lectura: exige el rol admin tanto en la ruta como en la API. */
export default function AdminPanel() {
  const { token, usuario } = useAutenticacion();
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setDatos(await panelAdmin(token));
    } catch (errorApi) {
      setError(errorApi.message || 'No se pudo cargar el panel de administración.');
    } finally {
      setCargando(false);
    }
  }, [token]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <>
      <DocumentoTitulo
        titulo="Panel de administración · Entrenador de ruso"
        descripcion="Métricas globales de la plataforma, visibles solo para administradores."
      />
      <section className="seccion">
        <p className="eyebrow">Hola, {usuario?.nombre || 'administrador'}</p>
        <div className="tarjeta-curso__cabecera">
          <h1>Panel de administración</h1>
          <Insignia tono="ambar">Admin</Insignia>
        </div>
        <p className="texto-suave">
          Vista de solo lectura. Los permisos se comprueban otra vez en la API.
        </p>

        {cargando ? <EstadoCarga mensaje="Cargando métricas…" /> : null}
        {error ? <EstadoError mensaje={error} onReintentar={cargar} /> : null}

        {!cargando && !error && datos ? (
          <>
            <div className="rejilla-metricas">
              {METRICAS.map(([clave, etiqueta]) => (
                <article className="tarjeta metrica" key={clave}>
                  <span className="metrica__valor">{datos[clave] ?? 0}</span>
                  <span className="metrica__etiqueta">{etiqueta}</span>
                </article>
              ))}
            </div>

            <section aria-labelledby="usuarios-recientes-titulo" className="seccion">
              <h2 id="usuarios-recientes-titulo">Últimas cuentas creadas</h2>
              {Array.isArray(datos.usuarios_recientes) && datos.usuarios_recientes.length ? (
                <div className="tabla-contenedor">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Nombre</th>
                        <th scope="col">Correo</th>
                        <th scope="col">Rol</th>
                        <th scope="col">Alta</th>
                      </tr>
                    </thead>
                    <tbody>
                      {datos.usuarios_recientes.map((cuenta) => (
                        <tr key={cuenta.id}>
                          <td>{cuenta.nombre}</td>
                          <td>{cuenta.email}</td>
                          <td>{cuenta.rol}</td>
                          <td>
                            {cuenta.creado_en
                              ? new Date(cuenta.creado_en).toLocaleDateString('es-ES')
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EstadoVacio titulo="Sin cuentas recientes" mensaje="Aún no hay usuarios registrados." />
              )}
            </section>
          </>
        ) : null}
      </section>
    </>
  );
}
