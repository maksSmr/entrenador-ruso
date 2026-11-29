import { buscarVoz, hablar, limpiarTextoParaVoz } from '../utilidades/audio';

class UtteranceFalso {
  constructor(texto) {
    this.text = texto;
  }
}

function instalarSintesis(voces) {
  const escuchas = {};
  const habladas = [];
  window.SpeechSynthesisUtterance = UtteranceFalso;
  window.speechSynthesis = {
    getVoices: jest.fn(() => voces),
    cancel: jest.fn(),
    speak: jest.fn((enunciado) => habladas.push(enunciado)),
    addEventListener: jest.fn((evento, callback) => {
      escuchas[evento] = callback;
    }),
    removeEventListener: jest.fn(),
  };
  return { escuchas, habladas };
}

afterEach(() => {
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
});

describe('pronunciación en ruso', () => {
  it('limpia puntuación y acentos antes de hablar', () => {
    expect(limpiarTextoParaVoz('¡Приве́т!')).toBe('Привет');
  });

  it('elige voz ru-RU y lee el cirílico sin sonido español', () => {
    const rusa = { lang: 'ru-RU', name: 'Milena' };
    const { habladas } = instalarSintesis([{ lang: 'es-ES', name: 'Española' }, rusa]);

    const resultado = hablar('¡Привет!', { idioma: 'ruso' });

    expect(resultado.ok).toBe(true);
    expect(buscarVoz('ruso')).toBe(rusa);
    expect(habladas).toHaveLength(1);
    expect(habladas[0].text).toBe('Привет');
    expect(habladas[0].lang).toBe('ru-RU');
    expect(habladas[0].voice).toBe(rusa);
    expect(habladas[0].rate).toBeGreaterThan(0.8);
  });

  it('no imita el ruso con una voz española', () => {
    const { habladas } = instalarSintesis([{ lang: 'es-ES', name: 'Española' }]);

    const resultado = hablar('Привет', { idioma: 'ruso' });

    expect(resultado.ok).toBe(false);
    expect(resultado.mensaje).toMatch(/no hay voz rusa/i);
    expect(habladas).toHaveLength(0);
  });

  it('espera a voiceschanged si el navegador aún no carga las voces', () => {
    let voces = [];
    const { escuchas, habladas } = instalarSintesis(voces);
    window.speechSynthesis.getVoices = jest.fn(() => voces);

    const resultado = hablar('Привет', { idioma: 'ruso' });

    expect(resultado.diferido).toBe(true);
    expect(habladas).toHaveLength(0);

    voces = [{ lang: 'ru-RU', name: 'Milena' }];
    escuchas.voiceschanged();

    expect(habladas).toHaveLength(1);
    expect(habladas[0].text).toBe('Привет');
    expect(habladas[0].voice).toBe(voces[0]);
  });

  it('no improvisa una voz si no puede esperar a que carguen', () => {
    const { habladas } = instalarSintesis([]);
    delete window.speechSynthesis.addEventListener;

    const resultado = hablar('Привет', { idioma: 'ruso' });

    expect(resultado.ok).toBe(false);
    expect(habladas).toHaveLength(0);
  });
});
