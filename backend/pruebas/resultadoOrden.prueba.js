import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const query = jest.fn();
const release = jest.fn();
const connect = jest.fn(() => ({ query, release }));
jest.unstable_mockModule('../src/config/baseDatos.js', () => ({ pool: { query, connect } }));

const { guardarResultado } = await import('../src/servicios/orden.servicio.js');
const { ErrorApi } = await import('../src/utilidades/errorApi.js');

const fecha = new Date('2026-11-29T12:00:00.000Z');

beforeEach(() => {
  query.mockReset();
  release.mockReset();
  connect.mockClear();
});

describe('servicio de resultados de ordenación', () => {
  test('premia una ronda perfecta igual que el quiz', async () => {
    query
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 7 }], rowCount: 1 }) // INSERT único
      .mockResolvedValueOnce({
        rows: [{ xp: '90', racha: 6, ultima_actividad: fecha.toISOString() }],
      })
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }) // UPDATE usuario
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }); // COMMIT

    const resultado = await guardarResultado(
      { modo: 'letras', clave: 'letras-abc123', aciertos: 4, total: 4 },
      3,
      fecha,
    );

    expect(resultado).toEqual({
      xp_ganado: 60,
      xp_total: 150,
      racha: 6,
      nivel: 2,
      ya_premiado: false,
      aciertos: 4,
      total: 4,
    });
    expect(query.mock.calls[3][1][0]).toBe(150);
    expect(release).toHaveBeenCalledTimes(1);
  });

  test('no suma XP doble al repetir un ejercicio ya premiado', async () => {
    query
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }) // BEGIN
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // conflicto: ya existe
      .mockResolvedValueOnce({
        rows: [{ xp: '150', racha: 6, ultima_actividad: fecha.toISOString() }],
      })
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }); // COMMIT

    const resultado = await guardarResultado(
      { modo: 'palabras', clave: 'palabras-abc123', aciertos: 3, total: 4 },
      3,
      fecha,
    );

    expect(resultado).toMatchObject({
      xp_ganado: 0,
      xp_total: 150,
      ya_premiado: true,
      nivel: 2,
    });
    expect(query).toHaveBeenCalledTimes(4); // BEGIN, INSERT, SELECT, COMMIT (sin UPDATE)
    expect(query.mock.calls.some(([sql]) => /UPDATE usuarios/.test(sql))).toBe(false);
  });

  test('una ronda sin aciertos no se registra ni entra en la racha', async () => {
    query
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }) // BEGIN
      .mockResolvedValueOnce({ rows: [], rowCount: 1 }); // COMMIT

    const resultado = await guardarResultado(
      { modo: 'letras', clave: 'letras-abc123', aciertos: 0, total: 4 },
      3,
      fecha,
    );

    expect(resultado.xp_ganado).toBe(0);
    expect(resultado.ya_premiado).toBe(false);
    expect(query).toHaveBeenCalledTimes(2);
  });

  test('rechaza más aciertos que ejercicios antes de tocar la base de datos', async () => {
    await expect(
      guardarResultado({ modo: 'letras', clave: 'letras-abc123', aciertos: 9, total: 4 }, 3),
    ).rejects.toBeInstanceOf(ErrorApi);
    expect(connect).not.toHaveBeenCalled();
  });
});
