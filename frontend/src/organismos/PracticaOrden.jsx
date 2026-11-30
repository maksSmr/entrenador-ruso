import { useCallback, useMemo, useRef, useState } from 'react';
import Boton from '../atomos/Boton';
import BarraProgreso from '../moleculas/BarraProgreso';
import { hablar } from '../utilidades/audio';
import {
  claveResultadoEjercicio,
  comprobarOrden,
  configuracionModo,
} from '../utilidades/ejerciciosOrden';
import { enviarResultadoOrden } from '../servicios/api';

/**
 * Ordenar letras → palabra rusa, o palabras → oración rusa.
 * Cada acierto envía su XP al momento. La clave es estable por ejercicio y el
 * guardia local evita sumar dos veces aunque se vuelva a comprobar la ficha.
 */
export default function PracticaOrden({ modo = 'letras', tarjetas = [], token }) {
  const config = configuracionModo(modo, { tarjetas });
  const [indice, setIndice] = useState(0);
  const [seleccion, setSeleccion] = useState([]);
  const [resultado, setResultado] = useState(null);
  const [avisoAudio, setAvisoAudio] = useState('');
  const [corregidas, setCorregidas] = useState(() => new Set());
  const [finalizado, setFinalizado] = useState(false);
  const [xpPorEjercicio, setXpPorEjercicio] = useState({});
  const [errorXP, setErrorXP] = useState(null);
  const [guardandoXP, setGuardandoXP] = useState(0);
  const premiadasRef = useRef(new Set());
  const enCursoRef = useRef(new Set());

  const aciertos = corregidas.size;
  const item = config.items[indice];
  const esperadaActual = item?.esperada ?? '';
  const fichas = item
    ? item.desordenadas.map((texto, posicion) => ({ id: `${indice}-${posicion}`, texto }))
    : [];
  const seleccionIds = seleccion.map((ficha) => ficha.id);
  const disponibles = fichas.filter((ficha) => !seleccionIds.includes(ficha.id));
  const claveEjercicio = useMemo(
    () => (esperadaActual ? claveResultadoEjercicio(modo, { esperada: esperadaActual }) : ''),
    [modo, esperadaActual],
  );
  const xpTotal = Object.values(xpPorEjercicio).reduce((suma, xp) => suma + xp, 0);

  const registrarAcierto = useCallback(
    async (clave) => {
      if (!token || !clave || premiadasRef.current.has(clave) || enCursoRef.current.has(clave)) {
        return;
      }
      enCursoRef.current.add(clave);
      setGuardandoXP((cantidad) => cantidad + 1);
      try {
        const datos = await enviarResultadoOrden(
          { modo, clave, aciertos: 1, total: config.items.length },
          token,
        );
        premiadasRef.current.add(clave);
        setXpPorEjercicio((anterior) => ({ ...anterior, [clave]: datos?.xp_ganado ?? 0 }));
        setErrorXP((anterior) => (anterior?.clave === clave ? null : anterior));
      } catch (errorApi) {
        setErrorXP({ clave, mensaje: errorApi.message ?? 'No se pudo registrar el XP' });
      } finally {
        enCursoRef.current.delete(clave);
        setGuardandoXP((cantidad) => Math.max(0, cantidad - 1));
      }
    },
    [token, modo, config.items.length],
  );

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
    if (comparacion.correcta) {
      // Un índice solo puede contar una vez, aunque vuelvas a comprobar la ficha.
      setCorregidas((anteriores) => new Set(anteriores).add(indice));
      registrarAcierto(claveEjercicio);
    }
  };

  const siguiente = () => {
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
    setAvisoAudio('');
    setCorregidas(new Set());
    setErrorXP(null);
    setFinalizado(false);
    // El XP ya ganado se conserva: repetir no puede dar puntos dos veces.
  };

  const escuchar = () => {
    const resultadoAudio = hablar(item.esperada, { idioma: 'ruso' });
    setAvisoAudio(resultadoAudio.ok ? '' : resultadoAudio.mensaje);
  };

  if (finalizado) {
    return (
      <section className="seccion seccion--estrecha" aria-live="polite">
        <div className="tarjeta aviso aviso--exito resumen-orden" role="status">
          <h2>¡Ronda terminada!</h2>
          <p>
            Acertaste {aciertos} de {config.items.length} ejercicios de {config.titulo.toLowerCase()}.
          </p>
          {guardandoXP > 0 ? <p>Registrando los últimos XP…</p> : null}
          {!token ? (
            <p className="texto-pequeno">Inicia sesión como alumno para registrar tus XP.</p>
          ) : null}
          {errorXP ? (
            <p className="aviso aviso--error">
              No se pudo registrar el XP de un acierto: {errorXP.mensaje}{' '}
              <Boton variante="fantasma" tamano="pequeno" onClick={() => registrarAcierto(errorXP.clave)}>
                Reintentar XP
              </Boton>
            </p>
          ) : null}
          <p className="resumen-orden__xp">XP ganados con tus respuestas: {xpTotal}</p>
          <p className="texto-pequeno texto-suave">
            Cada respuesta correcta suma XP al momento. Repetir un ejercicio ya premiado no suma
            puntos dos veces.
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

      <div className="tarjeta ejercicio modulo-clase modulo-clase--escritura">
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

        <div className="fila-acciones teclado-acciones">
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
        {resultado?.correcta ? (
          <p className="texto-pequeno texto-suave" role="status" aria-live="polite">
            {xpPorEjercicio[claveEjercicio] !== undefined
              ? `+${xpPorEjercicio[claveEjercicio]} XP registrados por este acierto.`
              : token
                ? 'Registrando el XP de este acierto…'
                : 'Inicia sesión como alumno para registrar tus XP.'}
          </p>
        ) : null}
        {errorXP?.clave === claveEjercicio ? (
          <p className="aviso aviso--error">
            No se pudo registrar el XP: {errorXP.mensaje}{' '}
            <Boton variante="fantasma" tamano="pequeno" onClick={() => registrarAcierto(claveEjercicio)}>
              Reintentar XP
            </Boton>
          </p>
        ) : null}
      </div>
    </section>
  );
}
