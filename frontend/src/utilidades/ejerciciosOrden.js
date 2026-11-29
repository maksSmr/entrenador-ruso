import { compararRespuesta } from './cirilico';

/** Datos fijos para que los ejercicios sean repetibles y fáciles de probar. */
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

export function configuracionModo(modo) {
  return MODOS_ORDEN[modo] || MODOS_ORDEN.letras;
}

/** Compara el orden elegido con la respuesta esperada usando la tolerancia habitual. */
export function comprobarOrden(seleccion, esperada, modo = 'letras') {
  const { separador } = configuracionModo(modo);
  return compararRespuesta(seleccion.join(separador), esperada);
}
