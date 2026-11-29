import { useState } from 'react';
import Boton from '../atomos/Boton';
import Insignia from '../atomos/Insignia';
import { hablar, codigoIdioma } from '../utilidades/audio';

/**
 * Tarjeta de vocabulario. En práctica se voltea con una animación 3D; en el
 * listado se muestran palabra y traducción a la vez, como antes.
 */
export default function TarjetaPalabra({
  tarjeta,
  idioma = 'ruso',
  volteada = true,
  interactiva = false,
  onVoltear,
  children,
}) {
  const [avisoAudio, setAvisoAudio] = useState('');
  const conVolteo = interactiva && typeof onVoltear === 'function';
  const mostrarDorso = conVolteo ? volteada : true;

  const reproducir = (evento) => {
    evento.stopPropagation();
    const resultado = hablar(tarjeta.palabra, { idioma });
    setAvisoAudio(resultado.ok ? '' : resultado.mensaje);
  };

  const etiquetaAcento =
    tarjeta.acento_posicion
      ? `Acento tónico en la vocal ${tarjeta.acento_posicion} de ${tarjeta.palabra}. Se marca con acento agudo.`
      : undefined;

  const girarConTeclado = (evento) => {
    // Solo la tarjeta voltea; Enter en «Escuchar» no debe girarla también.
    if (!conVolteo || evento.target !== evento.currentTarget) return;
    if (evento.key === 'Enter' || evento.key === ' ' || evento.key === 'Spacebar') {
      evento.preventDefault();
      onVoltear();
    }
  };

  const clases = [
    'tarjeta',
    'tarjeta-palabra',
    conVolteo ? 'tarjeta-palabra--con-volteo' : 'tarjeta-palabra--estatica',
    conVolteo && volteada ? 'tarjeta-palabra--volteada' : '',
    interactiva ? 'tarjeta-palabra--interactiva' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      className={clases}
      onClick={conVolteo ? onVoltear : undefined}
      onKeyDown={conVolteo ? girarConTeclado : undefined}
      role={conVolteo ? 'button' : undefined}
      tabIndex={conVolteo ? 0 : undefined}
      aria-label={
        conVolteo
          ? `Tarjeta: ${tarjeta.palabra}. ${volteada ? 'Traducción visible.' : ''} Pulsa Intro o Espacio para voltear.`
          : undefined
      }
      aria-pressed={conVolteo ? volteada : undefined}
    >
      <div className="tarjeta-palabra__interno">
        <div
          className="tarjeta-palabra__cara tarjeta-palabra__cara--frente"
          aria-hidden={conVolteo && volteada ? true : undefined}
        >
          {tarjeta.imagen_url ? (
            <img className="tarjeta-palabra__imagen" src={tarjeta.imagen_url} alt={`Imagen de ${tarjeta.palabra}`} />
          ) : null}
          <div className="tarjeta-palabra__palabra">
            <h3>{tarjeta.palabra}</h3>
            <Boton
              variante="fantasma"
              tamano="pequeno"
              onClick={reproducir}
              disabled={conVolteo && volteada}
              tabIndex={conVolteo && volteada ? -1 : undefined}
              aria-label={`Escuchar ${tarjeta.palabra} en ${idioma} (${codigoIdioma(idioma)})`}
            >
              <span aria-hidden="true">🔊</span> Escuchar
            </Boton>
          </div>
          <p className="texto-suave" aria-live="polite">
            {avisoAudio}
          </p>
          {tarjeta.transliteracion ? <p className="texto-suave">{tarjeta.transliteracion}</p> : null}
          {tarjeta.acento_posicion ? (
            <span aria-label={etiquetaAcento}>
              <Insignia tono="ambar">Acento {tarjeta.acento_posicion}</Insignia>
            </span>
          ) : null}
          {conVolteo && !volteada ? (
            <p className="pista-volteo">Pulsa, Intro o Espacio para ver la traducción</p>
          ) : null}
        </div>

        {mostrarDorso ? (
          <div className="tarjeta-palabra__cara tarjeta-palabra__cara--dorso">
            <div className="tarjeta-palabra__dorso">
              <p className="tarjeta-palabra__traduccion">{tarjeta.traduccion}</p>
              {tarjeta.ejemplo_ruso ? (
                <p className="ejemplo-ruso" lang={codigoIdioma(idioma)}>
                  {tarjeta.ejemplo_ruso}
                </p>
              ) : null}
              {tarjeta.ejemplo_traduccion ? (
                <p className="texto-suave texto-pequeno">{tarjeta.ejemplo_traduccion}</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
      {conVolteo ? (
        <span className="sr-only" role="status" aria-live="polite">
          {volteada ? 'Traducción visible' : 'Palabra visible'}
        </span>
      ) : null}
      {children}
    </article>
  );
}
