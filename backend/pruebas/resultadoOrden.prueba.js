import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const query = jest.fn();
const release = jest.fn();
const connect = jest.fn(() => ({ query, release }));
jest.unstable_mockModule('../src/config/baseDatos.js', () => ({ pool: { query, connect } }));

const {
  guardarResultado,
  reiniciarCacheTablaOrden,
} = await import('../src/servicios/orden.servicio.js');
const { ErrorApi } = await import('../src/utilidades/errorApi.js');

const fecha = new Date('2026-11-29T12:00:00.000Z');
const ayer = new Date('2026-11-28T12:00:00.000Z');
const ok = { rows: [], rowCount: 1 };

beforeEach(() => {
  query.mockReset();
  release.mockReset();
  connect.mockClear();
  reiniciarCacheTablaOrden();
  query.mockResolvedValueOnce({ rows: [{ existe: true }] }); // comprueba la tabla (una vez por proceso)
});

describe('servicio de resultados de ordenación', () => {
  test('premia cada respuesta correcta con 10 XP al momento', async () => {
    query
      .mockResolvedValueOnce(ok) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 7 }], rowCount: 1 }) // INSERT único
      .mockResolvedValueOnce({
        rows: [{ xp: '130', racha: 6, ultima_actividad: fecha.toISOString() }],
      })
      .mockResolvedValueOnce(ok) // UPDATE usuario
      .mockResolvedValueOnce(ok); // COMMIT

    const resultado = await guardarResultado(
      { modo: 'letras', clave: 'letras-ej-abc123', aciertos: 1, total: 4 },
      3,
      fecha,
    );

    expect(resultado).toEqual({
      xp_ganado: 10,
      xp_total: 140,
      racha: 6,
      nivel: 2,
      ya_premiado: false,
      aciertos: 1,
      total: 4,
    });
    expect(query.mock.calls[4][1][0]).toBe(140);
    expect(release).toHaveBeenCalledTimes(1);
  });

  test('no suma XP doble al volver a acertar el mismo ejercicio', async () => {
    query
      .mockResolvedValueOnce(ok) // BEGIN
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // conflicto: ya existe
      .mockResolvedValueOnce({
        rows: [{ xp: '150', racha: 6, ultima_actividad: fecha.toISOString() }],
      })
      .mockResolvedValueOnce(ok); // COMMIT

    const resultado = await guardarResultado(
      { modo: 'palabras', clave: 'palabras-ej-abc123', aciertos: 1, total: 4 },
      3,
      fecha,
    );

    expect(resultado).toMatchObject({
      xp_ganado: 0,
      xp_total: 150,
      ya_premiado: true,
      nivel: 2,
    });
    expect(query).toHaveBeenCalledTimes(5); // DDL, BEGIN, INSERT, SELECT, COMMIT (sin UPDATE)
    expect(query.mock.calls.some(([sql]) => /UPDATE usuarios/.test(sql))).toBe(false);
  });

  test('una respuesta fallida no se registra ni entra en la racha', async () => {
    query.mockResolvedValueOnce(ok).mockResolvedValueOnce(ok); // BEGIN, COMMIT

    const resultado = await guardarResultado(
      { modo: 'letras', clave: 'letras-ej-abc123', aciertos: 0, total: 4 },
      3,
      fecha,
    );

    expect(resultado.xp_ganado).toBe(0);
    expect(resultado.ya_premiado).toBe(false);
    expect(query).toHaveBeenCalledTimes(3);
  });

  test('da 10 XP extra cuando la racha llega a 7 días', async () => {
    query
      .mockResolvedValueOnce(ok) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 8 }], rowCount: 1 })
      .mockResolvedValueOnce({
        rows: [{ xp: '90', racha: 6, ultima_actividad: ayer.toISOString() }],
      })
      .mockResolvedValueOnce(ok) // UPDATE usuario
      .mockResolvedValueOnce(ok); // COMMIT

    const resultado = await guardarResultado(
      { modo: 'letras', clave: 'letras-ej-nueva', aciertos: 1, total: 4 },
      3,
      fecha,
    );

    expect(resultado).toMatchObject({ xp_ganado: 20, racha: 7, xp_total: 110 });
  });

  test('crea la tabla si la migración 011 no se aplicó', async () => {
    query.mockReset();
    reiniciarCacheTablaOrden();
    query
      .mockResolvedValueOnce({ rows: [{ existe: false }] })
      .mockResolvedValueOnce(ok)
      .mockResolvedValueOnce(ok) // BEGIN
      .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // conflicto: evita el UPDATE
      .mockResolvedValueOnce({ rows: [{ xp: '0', racha: 0, ultima_actividad: null }] })
      .mockResolvedValueOnce(ok); // COMMIT

    await guardarResultado(
      { modo: 'letras', clave: 'letras-ej-sin-tabla', aciertos: 1, total: 4 },
      3,
      fecha,
    );

    expect(query.mock.calls[1][0]).toMatch(/CREATE TABLE IF NOT EXISTS resultados_orden/);
  });

  test('rechaza más aciertos que ejercicios antes de tocar la base de datos', async () => {
    await expect(
      guardarResultado({ modo: 'letras', clave: 'letras-ej-abc123', aciertos: 9, total: 4 }, 3),
    ).rejects.toBeInstanceOf(ErrorApi);
    expect(connect).not.toHaveBeenCalled();
    expect(query).not.toHaveBeenCalled();
  });
});
