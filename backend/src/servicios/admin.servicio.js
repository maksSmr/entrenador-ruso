import { pool } from '../config/baseDatos.js';

/**
 * Panel exclusivo de administración: métricas globales de la plataforma.
 * No modifica el servicio de panel de maestro/alumno, que mantiene su contrato.
 */
export async function panelAdmin() {
  const [
    usuarios,
    maestros,
    alumnos,
    cursos,
    lecciones,
    tarjetas,
    planesPro,
    respuestas,
    quizzes,
    recientes,
  ] = await Promise.all([
    pool.query('SELECT COUNT(*)::integer AS total FROM usuarios'),
    pool.query("SELECT COUNT(*)::integer AS total FROM usuarios WHERE rol = 'maestro'"),
    pool.query("SELECT COUNT(*)::integer AS total FROM usuarios WHERE rol = 'alumno'"),
    pool.query('SELECT COUNT(*)::integer AS total FROM cursos'),
    pool.query('SELECT COUNT(*)::integer AS total FROM lecciones'),
    pool.query('SELECT COUNT(*)::integer AS total FROM tarjetas'),
    pool.query("SELECT COUNT(*)::integer AS total FROM suscripciones WHERE plan = 'pro'"),
    pool.query('SELECT COUNT(*)::integer AS total FROM respuestas_repaso'),
    pool.query('SELECT COUNT(*)::integer AS total FROM resultados_quiz'),
    pool.query(
      `SELECT id, nombre, email, rol, creado_en
         FROM usuarios
        ORDER BY creado_en DESC
        LIMIT 5`,
    ),
  ]);

  return {
    usuarios: usuarios.rows[0].total,
    maestros: maestros.rows[0].total,
    alumnos: alumnos.rows[0].total,
    cursos: cursos.rows[0].total,
    lecciones: lecciones.rows[0].total,
    tarjetas: tarjetas.rows[0].total,
    planes_pro: planesPro.rows[0].total,
    respuestas_repaso: respuestas.rows[0].total,
    resultados_quiz: quizzes.rows[0].total,
    usuarios_recientes: recientes.rows,
  };
}
