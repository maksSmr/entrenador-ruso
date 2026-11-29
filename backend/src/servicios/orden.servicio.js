import { pool } from '../config/baseDatos.js';
import { ErrorApi } from '../utilidades/errorApi.js';
import { actualizarRacha, nivelPorXp } from '../utilidades/racha.js';

const noEncontrado = () => new ErrorApi(404, 'Alumno no encontrado en tus cursos', 'no_encontrado');

/**
 * Registra una ronda de «Ordenar letras/palabras» y entrega XP como en el quiz:
 * 10 por acierto, 20 si es perfecta y 10 al llegar a 7/14/21… días de racha.
 * La clave estable + UNIQUE hace que reintentar o reiniciar no vuelva a dar XP.
 */
export async function guardarResultado(
  { modo, clave, aciertos, total },
  usuarioId,
  fecha = new Date(),
) {
  if (aciertos > total) {
    throw new ErrorApi(400, 'Los aciertos no pueden superar el total de ejercicios', 'resultado_invalido');
  }

  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');

    // Una ronda sin aciertos no se premia ni se marca: se puede volver a intentar.
    if (aciertos === 0) {
      await cliente.query('COMMIT');
      return {
        xp_ganado: 0,
        xp_total: null,
        racha: null,
        nivel: null,
        ya_premiado: false,
        aciertos,
        total,
      };
    }

    const insercion = await cliente.query(
      `INSERT INTO resultados_orden (usuario_id, modo, clave_ejercicio, aciertos, total)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (usuario_id, modo, clave_ejercicio) DO NOTHING
       RETURNING id`,
      [usuarioId, modo, clave, aciertos, total],
    );
    const esPrimeraVez = insercion.rowCount > 0;

    const { rows } = await cliente.query(
      'SELECT xp, racha, ultima_actividad FROM usuarios WHERE id = $1 FOR UPDATE',
      [usuarioId],
    );
    if (!rows.length) throw noEncontrado();
    const anterior = rows[0];

    let xpGanado = 0;
    let xpTotal = Number(anterior.xp);
    let racha = Number(anterior.racha);
    let nivel = nivelPorXp(xpTotal);

    if (esPrimeraVez) {
      const nuevoEstado = actualizarRacha(anterior.ultima_actividad, racha, fecha);
      const bonusRacha =
        nuevoEstado.racha !== racha && nuevoEstado.racha % 7 === 0 ? 10 : 0;
      xpGanado = aciertos * 10 + (aciertos === total ? 20 : 0) + bonusRacha;
      xpTotal += xpGanado;
      racha = nuevoEstado.racha;
      nivel = nivelPorXp(xpTotal);

      await cliente.query(
        'UPDATE usuarios SET xp = $1, racha = $2, ultima_actividad = $3 WHERE id = $4',
        [xpTotal, racha, nuevoEstado.ultima_actividad, usuarioId],
      );
    }

    await cliente.query('COMMIT');

    return {
      xp_ganado: xpGanado,
      xp_total: xpTotal,
      racha,
      nivel,
      ya_premiado: !esPrimeraVez,
      aciertos,
      total,
    };
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}
