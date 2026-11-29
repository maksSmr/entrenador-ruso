import { useEffect, useRef, useState } from 'react';
import Boton from '../atomos/Boton';
import {
  crearReconocedor,
  mensajeErrorVoz,
  MENSAJES_VOZ,
} from '../utilidades/reconocimientoVoz';

/**
 * Micrófono reutilizable. No lanza excepciones al usuario: siempre deja un mensaje
 * accesible cuando el navegador no soporta voz o el permiso fue denegado.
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

  useEffect(
    () => () => {
      try {
        reconocedorRef.current?.abort?.();
      } catch {
        // El navegador ya cerró el reconocedor.
      }
    },
    [],
  );

  const escuchar = () => {
    setMensaje('');
    setTranscripcion('');

    const { reconocedor, motivo } = crearReconocedor({ idioma });
    if (!reconocedor) {
      const texto = MENSAJES_VOZ[motivo] || MENSAJES_VOZ.no_disponible;
      setMensaje(texto);
      onError?.(texto, motivo);
      return;
    }

    reconocedorRef.current = reconocedor;

    reconocedor.onresult = (evento) => {
      const texto = evento.results?.[0]?.[0]?.transcript?.trim() || '';
      if (!texto) {
        const aviso = MENSAJES_VOZ.sin_resultado;
        setMensaje(aviso);
        onError?.(aviso, 'sin_resultado');
        return;
      }
      setTranscripcion(texto);
      setMensaje(`Te escuchamos: ${texto}`);
      onResultado?.(texto);
    };

    reconocedor.onerror = (evento) => {
      const texto = mensajeErrorVoz(evento);
      setMensaje(texto);
      onError?.(texto, evento?.error);
    };

    reconocedor.onend = () => setEscuchando(false);

    try {
      reconocedor.start();
      setEscuchando(true);
    } catch {
      const texto = MENSAJES_VOZ.no_disponible;
      setMensaje(texto);
      setEscuchando(false);
      onError?.(texto, 'no_disponible');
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
          aria-label={`${etiqueta} en ruso con el micrófono`}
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
