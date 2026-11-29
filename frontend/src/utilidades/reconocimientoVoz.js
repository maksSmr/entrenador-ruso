/** Envoltorio del Web Speech API: sin dependencias y con mensajes en español. */

export const MENSAJES_VOZ = {
  no_soportado: 'Este navegador no reconoce la voz. Puedes escribir la respuesta con el teclado en pantalla.',
  no_disponible: 'No se pudo iniciar el micrófono. Cierra otras apps de audio e inténtalo de nuevo.',
  permiso_denegado: 'No diste permiso al micrófono. Actívalo en el navegador y vuelve a intentarlo.',
  sin_microfono: 'No encontramos un micrófono conectado. Conecta uno o usa el teclado.',
  sin_red: 'El reconocimiento de voz necesita conexión a internet. Inténtalo con red.',
  sin_resultado: 'No te escuchamos con claridad. Acércate al micrófono e inténtalo de nuevo.',
  cancelado: 'Escucha cancelada. Puedes intentarlo otra vez.',
  error: 'No pudimos entender la voz. Inténtalo de nuevo o escribe la respuesta.',
};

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

export function mensajeErrorVoz(error) {
  const codigo = error?.error || error?.name;
  if (codigo === 'not-allowed' || codigo === 'service-not-allowed') return MENSAJES_VOZ.permiso_denegado;
  if (codigo === 'audio-capture') return MENSAJES_VOZ.sin_microfono;
  if (codigo === 'network') return MENSAJES_VOZ.sin_red;
  if (codigo === 'no-speech') return MENSAJES_VOZ.sin_resultado;
  if (codigo === 'aborted') return MENSAJES_VOZ.cancelado;
  return MENSAJES_VOZ.error;
}
