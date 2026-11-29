/** Envoltorio del Web Speech API: sin dependencias y con mensajes en español. */

export const MENSAJES_VOZ = {
  no_soportado: 'Este navegador no reconoce la voz. Puedes escribir la respuesta con el teclado en pantalla.',
  no_disponible: 'No se pudo iniciar el micrófono. Cierra otras apps de audio e inténtalo de nuevo.',
  permiso_denegado: 'No diste permiso al micrófono. Actívalo en el navegador y vuelve a intentarlo.',
  sin_microfono: 'No encontramos un micrófono conectado. Conecta uno o usa el teclado.',
  sin_red: 'No detectamos conexión a internet. Conéctate y vuelve a intentarlo, o escribe la respuesta.',
  servicio_no_disponible:
    'El servicio de voz del navegador no respondió; no es un problema de tu WiFi. Revisa permisos, cierra otras apps de audio y comprueba que usas HTTPS o localhost. Reintenta o escribe la respuesta.',
  contexto_no_seguro:
    'El micrófono solo funciona en HTTPS o en localhost. Abre la página de forma segura o escribe la respuesta.',
  sin_resultado: 'No te escuchamos con claridad. Acércate al micrófono e inténtalo de nuevo.',
  cancelado: 'Escucha cancelada. Puedes intentarlo otra vez.',
  reintentando: 'El servicio de voz tardó; reintentando una vez…',
  preparando: 'Preparando el micrófono…',
  iniciado: 'Micrófono activo. Habla ahora en ruso.',
  sonido: 'Te escucho…',
  error: 'No pudimos entender la voz. Inténtalo de nuevo o escribe la respuesta.',
};

/** localhost es origen seguro aunque el navegador no exponga isSecureContext. */
export function esContextoSeguro() {
  if (typeof window === 'undefined') return false;
  if (typeof window.isSecureContext === 'boolean') return window.isSecureContext;
  return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location?.hostname || '');
}

export function estaEnLinea() {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function crearReconocedor({ idioma = 'ru-RU', continuo = false } = {}) {
  if (typeof window === 'undefined') {
    return { reconocedor: null, motivo: 'no_disponible' };
  }

  const Constructor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Constructor) {
    return { reconocedor: null, motivo: 'no_soportado' };
  }

  try {
    const reconocedor = new Constructor();
    reconocedor.lang = idioma;
    reconocedor.continuous = continuo;
    reconocedor.interimResults = false;
    reconocedor.maxAlternatives = 1;
    return { reconocedor, motivo: null };
  } catch {
    return { reconocedor: null, motivo: 'no_disponible' };
  }
}

/**
 * Chrome informa `network` cuando el servicio de voz del navegador falla, no
 * solo cuando el usuario se quedó sin internet. Por eso el contexto manda.
 */
export function mensajeErrorVoz(
  error,
  { enLinea = estaEnLinea(), contextoSeguro = esContextoSeguro() } = {},
) {
  const codigo = error?.error || error?.name;
  if (codigo === 'not-allowed') return MENSAJES_VOZ.permiso_denegado;
  if (codigo === 'service-not-allowed') {
    return contextoSeguro ? MENSAJES_VOZ.servicio_no_disponible : MENSAJES_VOZ.contexto_no_seguro;
  }
  if (codigo === 'audio-capture') return MENSAJES_VOZ.sin_microfono;
  if (codigo === 'network') {
    return enLinea ? MENSAJES_VOZ.servicio_no_disponible : MENSAJES_VOZ.sin_red;
  }
  if (codigo === 'no-speech') return MENSAJES_VOZ.sin_resultado;
  if (codigo === 'aborted') return MENSAJES_VOZ.cancelado;
  return MENSAJES_VOZ.error;
}

/** Solo un fallo de servicio transitorio se reintenta automáticamente. */
export function esReintentable(error) {
  const codigo = error?.error || error?.name;
  return codigo === 'network' || codigo === 'service-not-allowed';
}

/** Toma el resultado final si existe; si no, el último parcial (pruebas incluidas). */
export function textoDelResultado(evento) {
  const resultados = Array.from(evento?.results || []);
  const final = resultados.find((resultado) => resultado?.isFinal === true);
  const elegido = final || resultados[resultados.length - 1];
  return String(elegido?.[0]?.transcript || '').trim();
}

/**
 * Comprobación previa opcional: si el navegador expone getUserMedia, pedimos
 * permiso antes de start(). Así un permiso denegado no se disfraza de fallo de
 * red del reconocedor. Si no expone la API (JSDOM, Safari antiguo), se omite.
 */
export function comprobarPermisoMicrofono() {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return { ok: true, omitido: true };
  }

  return navigator.mediaDevices.getUserMedia({ audio: true }).then(
    (flujo) => {
      flujo.getTracks?.().forEach((pista) => pista.stop());
      return { ok: true, omitido: false };
    },
    (error) => {
      const detalle = `${error?.name || ''} ${error?.message || ''}`;
      if (/NotAllowed|Permission|Security/i.test(detalle)) {
        return { ok: false, mensaje: MENSAJES_VOZ.permiso_denegado, codigo: 'not-allowed' };
      }
      if (/NotFound|Devices|Overconstrained/i.test(detalle)) {
        return { ok: false, mensaje: MENSAJES_VOZ.sin_microfono, codigo: 'audio-capture' };
      }
      return { ok: false, mensaje: MENSAJES_VOZ.no_disponible, codigo: 'no_disponible' };
    },
  );
}
