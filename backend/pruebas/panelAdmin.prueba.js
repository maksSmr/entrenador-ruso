import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const query = jest.fn();
jest.unstable_mockModule('../src/config/baseDatos.js', () => ({ pool: { query } }));

const { panelAdmin } = await import('../src/servicios/admin.servicio.js');
const { exigirRol } = await import('../src/middlewares/exigirRol.js');
const { ROLES } = await import('../src/utilidades/constantes.js');
const { ErrorApi } = await import('../src/utilidades/errorApi.js');

beforeEach(() => {
  query.mockReset();
});

describe('panel de administración', () => {
  test('reúne métricas globales y usuarios recientes', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ total: 9 }] }) // usuarios
      .mockResolvedValueOnce({ rows: [{ total: 2 }] }) // maestros
      .mockResolvedValueOnce({ rows: [{ total: 6 }] }) // alumnos
      .mockResolvedValueOnce({ rows: [{ total: 4 }] }) // cursos
      .mockResolvedValueOnce({ rows: [{ total: 8 }] }) // lecciones
      .mockResolvedValueOnce({ rows: [{ total: 30 }] }) // tarjetas
      .mockResolvedValueOnce({ rows: [{ total: 1 }] }) // planes pro
      .mockResolvedValueOnce({ rows: [{ total: 12 }] }) // respuestas
      .mockResolvedValueOnce({ rows: [{ total: 5 }] }) // quizzes
      .mockResolvedValueOnce({
        rows: [{ id: 6, nombre: 'Admin', email: 'admin@ejemplo.es', rol: 'admin', creado_en: '2026-11-29T10:00:00Z' }],
      });

    const resultado = await panelAdmin();

    expect(resultado).toMatchObject({
      usuarios: 9,
      maestros: 2,
      alumnos: 6,
      cursos: 4,
      lecciones: 8,
      tarjetas: 30,
      planes_pro: 1,
      respuestas_repaso: 12,
      resultados_quiz: 5,
    });
    expect(resultado.usuarios_recientes).toHaveLength(1);
    expect(query).toHaveBeenCalledTimes(10);
  });

  test('el rol admin existe y está separado de maestro y alumno', () => {
    expect(ROLES).toEqual({ ADMIN: 'admin', MAESTRO: 'maestro', ALUMNO: 'alumno' });
  });

  test('exigirRol permite admin y bloquea a otros roles con 403', () => {
    const next = jest.fn();
    const middleware = exigirRol([ROLES.ADMIN, ROLES.MAESTRO]);

    middleware({ usuario: { rol: 'admin' } }, {}, next);
    middleware({ usuario: { rol: 'maestro' } }, {}, next);
    expect(next).toHaveBeenCalledTimes(2);

    middleware({ usuario: { rol: 'alumno' } }, {}, next);
    expect(next).toHaveBeenCalledTimes(3);
    expect(next.mock.calls[2][0]).toBeInstanceOf(ErrorApi);
    expect(next.mock.calls[2][0].status).toBe(403);
  });
});
