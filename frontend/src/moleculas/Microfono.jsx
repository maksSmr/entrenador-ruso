import { useEffect, useRef, useState } from 'react';
import Boton from '../atomos/Boton';
import { detenerAudio } from '../utilidades/audio';
import {
  crearReconocedor,
  mensajeErrorVoz,
  MENSAJES_VOZ,
  esContextoSeguro,
  estaEnLinea,
  esReintentable,
  textoDelResultado,
  comprobarPermisoMicrofono,
} from '../utilidades/reconocimientoVoz';

/**
 * Micrófono reutilizable. Cubre todo el ciclo del Web Speech API
 * (onstart/onaudiostart/onsoundstart/onspeechstart/onresult/onerror/onend),
 * vigila que no se quede «escuchando» para siempre y nunca lanza excepciones
 * al usuario: siempre deja un mensaje accesible y una salida por teclado.
 */
export default function Microfono({
  idioma = 'ru-RU',
  etiqueta = 'Pronunciar',
  onResultado,
  onError,
  tamano = 'pequeno',
}) {
  const [escuchando, setEscuchando] = useState(false);
  const [transcripcion, setTranscripcion] = useState('');
  const [mensaje, setMensaje] = useState('');
  const reconocedorRef = useRef(null);
  const reintentosRef = useRef(0);
  const errorPendienteRef = useRef(null);
  const temporizadoresRef = useRef([]);
  const sesionRef = useRef(0);
  const ocupadoRef = useRef(false);
  const iniciadoRef = useRef(false);
  const resultadoRef = useRef(false);
  const nombreIdioma = idioma === 'ru-RU' ? 'ruso' : idioma;

  const limpiarTemporizadores = () => {
    temporizadoresRef.current.forEach((temporizador) => clearTimeout(temporizador));
    temporizadoresRef.current = [];
  };

  const programar = (funcion, milisegundos) => {
    temporizadoresRef.current.push(setTimeout(funcion, milisegundos));
  };

  const detenerSesion = ({ abortar = true } = {}) => {
    sesionRef.current += 1;
    ocupadoRef.current = false;
    iniciadoRef.current = false;
    resultadoRef.current = false;
    limpiarTemporizadores();
    if (abortar) {
      try {
        reconocedorRef.current?.abort?.();
      } catch {
        // El navegador ya cerró el reconocedor.
      }
    }
    reconocedorRef.current = null;
    setEscuchando(false);
  };

  useEffect(
    () => () => {
      limpiarTemporizadores();
      try {
        reconocedorRef.current?.abort?.();
      } catch {
        // El navegador ya cerró el reconocedor.
      }
    },
    [],
  );

  const notarError = (texto, codigo) => {
    errorPendienteRef.current = null;
    detenerSesion();
    setMensaje(texto);
    onError?.(texto, codigo);
  };

  const iniciar = ({ reintento = false } = {}) => {
    detenerSesion();
    const idSesion = sesionRef.current;
    const esActual = () => sesionRef.current === idSesion;
    ocupadoRef.current = true;
    setEscuchando(true);

    const { reconocedor, motivo } = crearReconocedor({ idioma });
    if (!reconocedor) {
      const texto = MENSAJES_VOZ[motivo] || MENSAJES_VOZ.no_disponible;
      notarError(texto, motivo);
      return;
    }

    reconocedorRef.current = reconocedor;

    reconocedor.onstart = () => {
      if (!esActual()) return;
      iniciadoRef.current = true;
      setEscuchando(true);
      setMensaje(MENSAJES_VOZ.iniciado);
    };

    reconocedor.onaudiostart = () => {
      if (!esActual()) return;
      iniciadoRef.current = true;
      setMensaje(MENSAJES_VOZ.preparando);
    };

    reconocedor.onsoundstart = () => {
      if (esActual()) setMensaje(MENSAJES_VOZ.sonido);
    };

    reconocedor.onspeechstart = () => {
      if (esActual()) setMensaje(MENSAJES_VOZ.sonido);
    };

    reconocedor.onresult = (evento) => {
      if (!esActual()) return;
      errorPendienteRef.current = null;
      const texto = textoDelResultado(evento);
      if (!texto) {
        notarError(MENSAJES_VOZ.sin_resultado, 'sin_resultado');
        return;
      }
      limpiarTemporizadores();
      resultadoRef.current = true;
      setTranscripcion(texto);
      setMensaje(`Te escuchamos: ${texto}`);
      onResultado?.(texto);
    };

    reconocedor.onerror = (evento) => {
      if (!esActual()) return;
      const codigo = evento?.error || evento?.name;
      const puedeReintentar =
        esReintentable(evento) &&
        reintentosRef.current < 1 &&
        estaEnLinea() &&
        esContextoSeguro();

      if (puedeReintentar) {
        reintentosRef.current += 1;
        errorPendienteRef.current = evento;
        limpiarTemporizadores();
        setMensaje(MENSAJES_VOZ.reintentando);
        // Si el navegador no dispara onend, reintentamos igualmente.
        programar(() => {
          if (!esActual() || !errorPendienteRef.current) return;
          errorPendienteRef.current = null;
          iniciar({ reintento: true });
        }, 500);
        return;
      }

      notarError(mensajeErrorVoz(evento), codigo);
    };

    reconocedor.onend = () => {
      if (!esActual()) return;
      if (errorPendienteRef.current) {
        limpiarTemporizadores();
        errorPendienteRef.current = null;
        iniciar({ reintento: true });
        return;
      }
      if (!resultadoRef.current) {
        notarError(MENSAJES_VOZ.sin_resultado, 'sin_resultado');
        return;
      }
      detenerSesion({ abortar: false });
    };

    // Vigilantes: sin onstart o sin voz, la interfaz deja de esperar y explica qué pasó.
    programar(() => {
      if (!esActual() || errorPendienteRef.current || iniciadoRef.current) return;
      notarError(MENSAJES_VOZ.no_disponible, 'no_disponible');
    }, 4000);

    programar(() => {
      if (!esActual() || errorPendienteRef.current || resultadoRef.current) return;
      setMensaje(MENSAJES_VOZ.sin_resultado);
      try {
        reconocedor.stop?.();
      } catch {
        notarError(MENSAJES_VOZ.sin_resultado, 'sin_resultado');
      }
    }, 9000);

    programar(() => {
      if (!esActual() || errorPendienteRef.current || resultadoRef.current) return;
      notarError(MENSAJES_VOZ.sin_resultado, 'sin_resultado');
    }, 12000);

    try {
      reconocedor.start();
    } catch {
      notarError(MENSAJES_VOZ.no_disponible, 'no_disponible');
    }
  };

  const escuchar = ({ reintento = false } = {}) => {
    if (ocupadoRef.current && !reintento) return;
    errorPendienteRef.current = null;
    if (!reintento) {
      reintentosRef.current = 0;
      setMensaje('');
      setTranscripcion('');
    }

    if (!esContextoSeguro()) {
      notarError(MENSAJES_VOZ.contexto_no_seguro, 'contexto_no_seguro');
      return;
    }
    if (!estaEnLinea()) {
      notarError(MENSAJES_VOZ.sin_red, 'network');
      return;
    }
    const Constructor = typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;
    if (!Constructor) {
      notarError(MENSAJES_VOZ.no_soportado, 'no_soportado');
      return;
    }

    // La síntesis del botón «Escuchar» puede contaminar el reconocimiento.
    detenerAudio();

    const permiso = comprobarPermisoMicrofono();
    if (permiso && typeof permiso.then === 'function') {
      ocupadoRef.current = true;
      setEscuchando(true);
      setMensaje(MENSAJES_VOZ.preparando);
      permiso.then((estado) => {
        if (!estado.ok) {
          notarError(estado.mensaje, estado.codigo);
          return;
        }
        iniciar({ reintento });
      });
      return;
    }
    if (!permiso.ok) {
      notarError(permiso.mensaje, permiso.codigo);
      return;
    }
    iniciar({ reintento });
  };

  return (
    <div className="microfono">
      <div className="fila-acciones">
        <Boton
          variante="secundario"
          tamano={tamano}
          onClick={escuchar}
          disabled={escuchando}
          aria-label={`${etiqueta} en ${nombreIdioma} con el micrófono`}
        >
          <span aria-hidden="true">{escuchando ? '🎙️' : '🎤'}</span>{' '}
          {escuchando ? 'Escuchando…' : etiqueta}
        </Boton>
        {transcripcion || mensaje ? (
          <Boton variante="fantasma" tamano={tamano} onClick={escuchar} disabled={escuchando}>
            Reintentar
          </Boton>
        ) : null}
      </div>
      {transcripcion ? (
        <output className="microfono__texto" lang={idioma}>
          {transcripcion}
        </output>
      ) : null}
      <p className="texto-pequeno texto-suave" role="status" aria-live="polite">
        {mensaje}
      </p>
    </div>
  );
}
