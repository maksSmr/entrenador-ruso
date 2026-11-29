import {
  MENSAJES_VOZ,
  esContextoSeguro,
  esReintentable,
  mensajeErrorVoz,
} from '../utilidades/reconocimientoVoz';

describe('mensajes del micrófono', () => {
  it('distingue un fallo del servicio de una falta de internet', () => {
    const conRed = mensajeErrorVoz({ error: 'network' }, { enLinea: true, contextoSeguro: true });
    const sinRed = mensajeErrorVoz({ error: 'network' }, { enLinea: false, contextoSeguro: true });

    expect(conRed).toBe(MENSAJES_VOZ.servicio_no_disponible);
    expect(sinRed).toBe(MENSAJES_VOZ.sin_red);
    expect(conRed).not.toMatch(/no detectamos conexión/i);
  });

  it('explica el contexto no seguro y los permisos', () => {
    expect(
      mensajeErrorVoz(
        { error: 'service-not-allowed' },
        { enLinea: true, contextoSeguro: false },
      ),
    ).toBe(MENSAJES_VOZ.contexto_no_seguro);
    expect(mensajeErrorVoz({ error: 'not-allowed' })).toBe(MENSAJES_VOZ.permiso_denegado);
    expect(esContextoSeguro()).toBe(true);
  });

  it('solo reintenta el error transitorio de red', () => {
    expect(esReintentable({ error: 'network' })).toBe(true);
    expect(esReintentable({ error: 'not-allowed' })).toBe(false);
  });
});
