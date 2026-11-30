import { compararRespuesta, quitarAcento } from './cirilico';

/** Datos fijos: se usan si el alumno aún no tiene material de clase. */
export const PALABRAS_PARA_ORDENAR = [
  { esperada: 'мама', pista: 'mamá', desordenadas: ['м', 'а', 'а', 'м'] },
  { esperada: 'книга', pista: 'libro', desordenadas: ['г', 'а', 'к', 'и', 'н'] },
  { esperada: 'вода', pista: 'agua', desordenadas: ['д', 'а', 'в', 'о'] },
  { esperada: 'привет', pista: 'hola', desordenadas: ['т', 'и', 'в', 'е', 'р', 'п'] },
];

export const FRASES_PARA_ORDENAR = [
  {
    esperada: 'Я учу русский язык.',
    pista: 'Estudio ruso.',
    desordenadas: ['язык.', 'Я', 'русский', 'учу'],
  },
  { esperada: 'Это книга.', pista: 'Este es un libro.', desordenadas: ['книга.', 'Это'] },
  {
    esperada: 'Я люблю читать.',
    pista: 'Me encanta leer.',
    desordenadas: ['читать.', 'люблю', 'Я'],
  },
  { esperada: 'Спасибо большое!', pista: '¡Muchas gracias!', desordenadas: ['большое!', 'Спасибо'] },
];

export const MODOS_ORDEN = {
  letras: {
    titulo: 'Ordenar letras',
    items: PALABRAS_PARA_ORDENAR,
    etiqueta: 'letras',
    separador: '',
  },
  palabras: {
    titulo: 'Ordenar palabras',
    items: FRASES_PARA_ORDENAR,
    etiqueta: 'palabras',
    separador: ' ',
  },
};

const LIMITE_EJERCICIOS = 8;
const CIRILICO = /[\u0400-\u04FF]/;

function semillaTexto(texto) {
  let valor = 0;
  for (const caracter of String(texto)) {
    valor = (valor * 31 + (caracter.codePointAt(0) || 0)) >>> 0;
  }
  return valor || 1;
}

/** Baraja de forma repetible: la misma tarjeta siempre sale en el mismo orden. */
export function desordenar(items, semilla = '') {
  const copia = [...items];
  if (copia.length < 2) return copia;

  let estado = semillaTexto(`${semilla}:${copia.join('|')}`);
  const azar = () => {
    estado = (estado * 1664525 + 1013904223) >>> 0;
    return estado / 0x100000000;
  };

  for (let indice = copia.length - 1; indice > 0; indice -= 1) {
    const otro = Math.floor(azar() * (indice + 1));
    [copia[indice], copia[otro]] = [copia[otro], copia[indice]];
  }

  if (copia.join('|') === items.join('|')) copia.push(copia.shift());
  return copia;
}

function palabrasDeFrase(texto) {
  return String(texto || '')
    .trim()
    .split(/\s+/)
    .map((palabra) => quitarAcento(palabra).trim())
    .filter(Boolean);
}

function palabraCirilica(texto) {
  const limpia = quitarAcento(String(texto || '').trim());
  return Array.from(limpia).filter((caracter) => CIRILICO.test(caracter)).join('');
}

/** Convierte tarjetas reales en ejercicios de letras o de palabras. */
export function ejerciciosDesdeTarjetas(tarjetas, modo = 'letras') {
  const lista = Array.isArray(tarjetas) ? tarjetas : [];

  if (modo === 'palabras') {
    return lista
      .map((tarjeta, indice) => {
        const palabras = palabrasDeFrase(tarjeta.ejemplo_ruso || tarjeta.frase_rusa || '');
        if (palabras.length < 2) return null;
        return {
          esperada: palabras.join(' '),
          pista: String(
            tarjeta.ejemplo_traduccion || tarjeta.traduccion || 'oración en ruso',
          ).trim(),
          desordenadas: desordenar(palabras, `${indice}-palabras`),
        };
      })
      .filter(Boolean)
      .slice(0, LIMITE_EJERCICIOS);
  }

  return lista
    .map((tarjeta, indice) => {
      const esperada = palabraCirilica(tarjeta.palabra);
      if (esperada.length < 2) return null;
      return {
        esperada,
        pista: String(tarjeta.traduccion || tarjeta.transliteracion || 'palabra en ruso').trim(),
        desordenadas: desordenar(Array.from(esperada), `${indice}-letras`),
      };
    })
    .filter(Boolean)
    .slice(0, LIMITE_EJERCICIOS);
}

/** Frases y palabras del alumno para la sección de ejemplos de Bases. */
export function ejemplosDesdeTarjetas(tarjetas) {
  const vistos = new Set();
  return (Array.isArray(tarjetas) ? tarjetas : [])
    .map((tarjeta) => {
      const ruso = quitarAcento(
        String(tarjeta.ejemplo_ruso || tarjeta.palabra || '').trim(),
      );
      if (!ruso || vistos.has(ruso)) return null;
      vistos.add(ruso);
      return {
        ruso,
        transliteracion: String(tarjeta.transliteracion || '').trim(),
        espanol: String(
          tarjeta.ejemplo_traduccion || tarjeta.traduccion || 'Del material de tu clase',
        ).trim(),
      };
    })
    .filter(Boolean)
    .slice(0, 6);
}

export function configuracionModo(modo, { tarjetas = [] } = {}) {
  const clave = MODOS_ORDEN[modo] ? modo : 'letras';
  const base = MODOS_ORDEN[clave];
  const dinamicos = ejerciciosDesdeTarjetas(tarjetas, clave);

  if (!dinamicos.length) {
    return { ...base, origen: 'ejemplos' };
  }

  // Una sola tarjeta no hace una ronda útil: se completa con ejemplos fijos.
  const items =
    dinamicos.length >= 2
      ? dinamicos
      : [...dinamicos, ...base.items].slice(0, Math.max(4, dinamicos.length));

  return { ...base, items, origen: 'clase' };
}

function hashClave(texto) {
  let hash = 2166136261;
  for (const caracter of texto) {
    hash ^= caracter.codePointAt(0) || 0;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function esperadaNormalizada(item) {
  return quitarAcento(String(item?.esperada ?? '')).trim().toLocaleLowerCase('es');
}

/**
 * Clave corta y estable para identificar una ronda completa (compatibilidad).
 */
export function claveResultadoOrden(modo = 'letras', items = []) {
  const contenido = (Array.isArray(items) ? items : [])
    .map(esperadaNormalizada)
    .filter(Boolean)
    .sort()
    .join('|');
  return `${modo}-${hashClave(`${modo}:${contenido}`)}`;
}

/**
 * Clave estable de UN ejercicio. El XP se registra al acertar cada ficha, así
 * que la clave va del contenido esperado: repetir la misma palabra no suma XP
 * dos veces, aunque cambie el orden de las tarjetas de la clase.
 */
export function claveResultadoEjercicio(modo = 'letras', item = {}) {
  return `${modo}-ej-${hashClave(`${modo}:ejercicio:${esperadaNormalizada(item)}`)}`;
}

/** Compara el orden elegido con la respuesta esperada usando la tolerancia habitual. */
export function comprobarOrden(seleccion, esperada, modo = 'letras') {
  const { separador } = configuracionModo(modo);
  return compararRespuesta(seleccion.join(separador), esperada);
}
