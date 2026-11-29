import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Boton from '../atomos/Boton';
import BarraProgreso from '../moleculas/BarraProgreso';
import Microfono from '../moleculas/Microfono';
import { hablar } from '../utilidades/audio';
import { compararRespuesta } from '../utilidades/cirilico';
import {
  claveResultadoOrden,
  comprobarOrden,
  configuracionModo,
} from '../utilidades/ejerciciosOrden';
import { enviarResultadoOrden } from '../servicios/api';

/**
 * Ordenar letras → palabra rusa, o palabras → oración rusa.
 * Feedback inmediato y XP real al terminar. La clave estable y el guardia local
 * evitan sumar dos veces aunque se reintente o se reinicie la misma ronda.
 */
export default function PracticaOrden({ modo = 'letras', tarjetas = [], token }) {
  const config = configuracionModo(modo, { tarjetas });
  const [indice, setIndice] = useState(0);
  const [seleccion, setSeleccion] = useState([]);
  const [resultado, setResultado] = useState(null);
  const [voz, setVoz] = useState(null);
  const [avisoAudio, setAvisoAudio] = useState('');
  const [corregidas, setCorregidas] = useState(() => new Set());
  const [finalizado, setFinalizado] = useState(false);
  const [estadoXP, setEstadoXP] = useState(null);
  const envioXPRef = useRef(false);

  const aciertos = corregidas.size;
  const item = config.items[indice];
  const fichas = item
    ? item.desordenadas.map((texto, posicion) => ({ id: `${indice}-${posicion}`, texto }))
    : [];
  const seleccionIds = seleccion.map((ficha) => ficha.id);
  const disponibles = fichas.filter((ficha) => !seleccionIds.includes(ficha.id));
  const contenidoClave = config.items.map((ejercicio) => ejercicio.esperada).join('|');
  const clave = useMemo(
    () => claveResultadoOrden(modo, config.items),
    // La clave depende del contenido, no de la identidad del array recalculado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [modo, contenidoClave],
  );

  const registrarXP = useCallback(async () => {
    if (!token || envioXPRef.current) return;
    envioXPRef.current = true;
    setEstadoXP({ estado: 'guardando' });
    try {
      const datos = await enviarResultadoOrden(
        { modo, clave, aciertos, total: config.items.length },
        token,
      );
      setEstadoXP({ estado: 'listo', datos });
    } catch (errorApi) {
      envioXPRef.current = false;
      setEstadoXP({ estado: 'error', mensaje: errorApi.message });
    }
  }, [token, modo, clave, aciertos, config.items.length]);

  useEffect(() => {
    if (!finalizado) return;
    if (!token) {
      setEstadoXP({ estado: 'sin_sesion' });
      return;
    }
    if (envioXPRef.current) {
      setEstadoXP({
        estado: 'listo',
        datos: { xp_ganado: 0, ya_premiado: true, xp_total: null, nivel: null, racha: null },
      });
      return;
    }
    registrarXP();
  }, [finalizado, token, registrarXP]);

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
    // Un índice solo puede contar una vez, aunque vuelvas a comprobar la misma ficha.
    if (comparacion.correcta) {
      setCorregidas((anteriores) => new Set(anteriores).add(indice));
    }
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
    setCorregidas(new Set());
    setEstadoXP(null);
    setFinalizado(false);
    // envioXPRef se mantiene: replayar no puede dar XP otra vez.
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
    const datosXP = estadoXP?.datos;
    return (
      <section className="seccion seccion--estrecha" aria-live="polite">
        <div className="tarjeta aviso aviso--exito resumen-orden" role="status">
          <h2>¡Ronda terminada!</h2>
          <p>
            Acertaste {aciertos} de {config.items.length} ejercicios de {config.titulo.toLowerCase()}.
          </p>
          {estadoXP?.estado === 'guardando' ? <p>Registrando tu XP…</p> : null}
          {estadoXP?.estado === 'sin_sesion' ? (
            <p className="texto-pequeno">Inicia sesión como alumno para registrar tus XP.</p>
          ) : null}
          {estadoXP?.estado === 'error' ? (
            <p className="aviso aviso--error">
              No se pudo registrar el XP: {estadoXP.mensaje}{' '}
              <Boton variante="fantasma" tamano="pequeno" onClick={registrarXP}>
                Reintentar registro
              </Boton>
            </p>
          ) : null}
          {datosXP ? (
            <>
              <p className="resumen-orden__xp">XP ganados: {datosXP.xp_ganado ?? 0}</p>
              <p className="texto-pequeno">
                Nivel: {datosXP.nivel ?? '—'} · Racha: {datosXP.racha ?? '—'} · Total:{' '}
                {datosXP.xp_total ?? '—'}
              </p>
              {datosXP.ya_premiado ? (
                <p className="texto-pequeno texto-suave">
                  Esta ronda ya tenía XP registrado; repetirla no suma puntos dos veces.
                </p>
              ) : null}
            </>
          ) : null}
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
        {voz ? (
          <p className="texto-pequeno" role="status" aria-live="polite">
            {voz.mensaje}
          </p>
        ) : null}
      </div>
    </section>
  );
}
