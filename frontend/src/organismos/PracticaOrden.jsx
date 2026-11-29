import { useState } from 'react';
import Boton from '../atomos/Boton';
import BarraProgreso from '../moleculas/BarraProgreso';
import Microfono from '../moleculas/Microfono';
import { hablar } from '../utilidades/audio';
import { compararRespuesta } from '../utilidades/cirilico';
import { comprobarOrden, configuracionModo } from '../utilidades/ejerciciosOrden';

/**
 * Ordenar letras → palabra rusa, o palabras → oración rusa.
 * Mismo patrón que las flashcards: feedback inmediato y sin nuevas llamadas a la API.
 */
export default function PracticaOrden({ modo = 'letras', tarjetas = [] }) {
  const config = configuracionModo(modo, { tarjetas });
  const [indice, setIndice] = useState(0);
  const [seleccion, setSeleccion] = useState([]);
  const [resultado, setResultado] = useState(null);
  const [voz, setVoz] = useState(null);
  const [avisoAudio, setAvisoAudio] = useState('');
  const [aciertos, setAciertos] = useState(0);
  const [finalizado, setFinalizado] = useState(false);

  const item = config.items[indice];
  const fichas = item
    ? item.desordenadas.map((texto, posicion) => ({ id: `${indice}-${posicion}`, texto }))
    : [];
  const seleccionIds = seleccion.map((ficha) => ficha.id);
  const disponibles = fichas.filter((ficha) => !seleccionIds.includes(ficha.id));

  const agregar = (ficha) => {
    setSeleccion((anterior) => [...anterior, ficha]);
    setResultado(null);
  };

  const quitar = (ficha) => {
    setSeleccion((anterior) => anterior.filter((actual) => actual.id !== ficha.id));
    setResultado(null);
  };

  const comprobar = () => {
    if (!item || seleccion.length !== fichas.length) {
      setResultado({ correcta: false, mensaje: `Usa todas las ${config.etiqueta} antes de comprobar.` });
      return;
    }
    const comparacion = comprobarOrden(
      seleccion.map((ficha) => ficha.texto),
      item.esperada,
      modo,
    );
    setResultado(comparacion);
    if (comparacion.correcta) setAciertos((valor) => valor + 1);
  };

  const siguiente = () => {
    setVoz(null);
    setAvisoAudio('');
    setResultado(null);
    setSeleccion([]);
    if (indice + 1 >= config.items.length) setFinalizado(true);
    else setIndice((valor) => valor + 1);
  };

  const reiniciar = () => {
    setIndice(0);
    setSeleccion([]);
    setResultado(null);
    setVoz(null);
    setAvisoAudio('');
    setAciertos(0);
    setFinalizado(false);
  };

  const escuchar = () => {
    const resultadoAudio = hablar(item.esperada, { idioma: 'ruso' });
    setAvisoAudio(resultadoAudio.ok ? '' : resultadoAudio.mensaje);
  };

  const usarVoz = (texto) => {
    const comparacion = compararRespuesta(texto, item.esperada);
    setVoz({
      texto,
      mensaje: comparacion.correcta
        ? `Pronunciación correcta: ${texto}`
        : `Dijiste «${texto}». ${comparacion.mensaje}`,
    });
  };

  if (finalizado) {
    return (
      <section className="seccion seccion--estrecha" aria-live="polite">
        <div className="tarjeta aviso aviso--exito" role="status">
          <h2>¡Ronda terminada!</h2>
          <p>
            Acertaste {aciertos} de {config.items.length} ejercicios de {config.titulo.toLowerCase()}.
          </p>
          <Boton onClick={reiniciar}>Practicar de nuevo</Boton>
        </div>
      </section>
    );
  }

  return (
    <section className="seccion seccion--estrecha ordenar" aria-labelledby="ordenar-titulo">
      <p className="texto-pequeno texto-suave">
        {config.origen === 'clase'
          ? 'Ejercicios con palabras y frases de tus clases.'
          : 'Ejercicios de ejemplo: aún no hay tarjetas en tus clases.'}
      </p>
      <p className="texto-pequeno">
        Ejercicio {indice + 1} de {config.items.length} · {aciertos} aciertos
      </p>
      <BarraProgreso valor={indice} maximo={config.items.length} etiqueta="Progreso del ejercicio" />

      <div className="tarjeta ejercicio">
        <h2 id="ordenar-titulo">{config.titulo}</h2>
        <p>
          Ordena las {config.etiqueta} para formar <strong>{item.pista}</strong> en ruso.
        </p>

        <div className="fila-acciones">
          <Boton variante="fantasma" tamano="pequeno" onClick={escuchar}>
            <span aria-hidden="true">🔊</span> Escuchar
          </Boton>
        </div>
        <p className="texto-pequeno texto-suave" role="status" aria-live="polite">
          {avisoAudio}
        </p>

        <Microfono
          idioma="ru-RU"
          etiqueta="Pronunciar"
          onResultado={usarVoz}
          onError={(mensaje) => setVoz({ texto: '', mensaje })}
        />

        <p className="texto-pequeno texto-suave">Tu respuesta:</p>
        <div className="ordenar__zona" aria-label="Tu respuesta">
          {seleccion.length === 0 ? (
            <span className="ordenar__zona--vacia">
              Pulsa las {config.etiqueta} en el orden correcto.
            </span>
          ) : (
            seleccion.map((ficha) => (
              <button
                type="button"
                key={ficha.id}
                className="ficha ficha--seleccionada"
                lang="ru"
                aria-pressed="true"
                aria-label={`Quitar ${ficha.texto} de la respuesta`}
                onClick={() => quitar(ficha)}
              >
                {ficha.texto}
              </button>
            ))
          )}
        </div>

        <div className="fichas" role="group" aria-label={`${config.etiqueta} disponibles`}>
          {disponibles.map((ficha) => (
            <button
              type="button"
              key={ficha.id}
              className="ficha"
              lang="ru"
              aria-pressed="false"
              onClick={() => agregar(ficha)}
            >
              {ficha.texto}
            </button>
          ))}
        </div>

        <div className="fila-acciones">
          <Boton onClick={comprobar}>Comprobar respuesta</Boton>
          <Boton variante="secundario" onClick={siguiente}>
            Siguiente
          </Boton>
        </div>
        <p
          className={`aviso ${resultado ? (resultado.correcta ? 'aviso--exito' : 'aviso--error') : ''}`}
          role="status"
          aria-live="polite"
        >
          {resultado ? `${resultado.correcta ? '✓ ' : '✗ '}${resultado.mensaje}` : ''}
        </p>
        {voz ? (
          <p className="texto-pequeno" role="status" aria-live="polite">
            {voz.mensaje}
          </p>
        ) : null}
      </div>
    </section>
  );
}
