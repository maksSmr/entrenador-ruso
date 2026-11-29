import { useEffect, useRef, useState } from 'react';
import Boton from '../atomos/Boton';
import {
  crearReconocedor,
  mensajeErrorVoz,
  MENSAJES_VOZ,
  esContextoSeguro,
  estaEnLinea,
  esReintentable,
} from '../utilidades/reconocimientoVoz';

/**
 * Micrófono reutilizable. No lanza excepciones al usuario: siempre deja un
 * mensaje accesible y distingue «sin red» de «el servicio de voz falló».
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
  const temporizadorRef = useRef(null);
  const nombreIdioma = idioma === 'ru-RU' ? 'ruso' : idioma;

  useEffect(
    () => () => {
      if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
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
    setMensaje(texto);
    setEscuchando(false);
    onError?.(texto, codigo);
  };

  const escuchar = ({ reintento = false } = {}) => {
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

    const { reconocedor, motivo } = crearReconocedor({ idioma });
    if (!reconocedor) {
      const texto = MENSAJES_VOZ[motivo] || MENSAJES_VOZ.no_disponible;
      notarError(texto, motivo);
      return;
    }

    reconocedorRef.current = reconocedor;

    reconocedor.onresult = (evento) => {
      errorPendienteRef.current = null;
      const texto = evento.results?.[0]?.[0]?.transcript?.trim() || '';
      if (!texto) {
        notarError(MENSAJES_VOZ.sin_resultado, 'sin_resultado');
        return;
      }
      setTranscripcion(texto);
      setMensaje(`Te escuchamos: ${texto}`);
      onResultado?.(texto);
    };

    reconocedor.onerror = (evento) => {
      const codigo = evento?.error || evento?.name;
      const puedeReintentar =
        esReintentable(evento) &&
        reintentosRef.current < 1 &&
        estaEnLinea() &&
        esContextoSeguro();

      if (puedeReintentar) {
        reintentosRef.current += 1;
        errorPendienteRef.current = evento;
        setMensaje(MENSAJES_VOZ.reintentando);
        // Si el navegador no dispara onend, reintentamos igualmente.
        temporizadorRef.current = setTimeout(() => {
          if (errorPendienteRef.current) {
            errorPendienteRef.current = null;
            escuchar({ reintento: true });
          }
        }, 500);
        return;
      }

      notarError(mensajeErrorVoz(evento), codigo);
    };

    reconocedor.onend = () => {
      if (errorPendienteRef.current) {
        if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
        errorPendienteRef.current = null;
        escuchar({ reintento: true });
        return;
      }
      setEscuchando(false);
    };

    try {
      reconocedor.start();
      setEscuchando(true);
    } catch {
      notarError(MENSAJES_VOZ.no_disponible, 'no_disponible');
    }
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
