import { act, fireEvent, render, screen } from '@testing-library/react';
import Microfono from '../moleculas/Microfono';

let instancias = [];

class ReconocedorFalso {
  constructor() {
    this.start = jest.fn();
    this.abort = jest.fn();
    instancias.push(this);
  }
}

beforeEach(() => {
  instancias = [];
  window.SpeechRecognition = ReconocedorFalso;
  delete window.webkitSpeechRecognition;
});

afterEach(() => {
  delete window.SpeechRecognition;
  delete window.webkitSpeechRecognition;
});

describe('micrófono con Web Speech API', () => {
  it('avisa amablemente si el navegador no reconoce voz', () => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
    render(<Microfono />);

    fireEvent.click(screen.getByRole('button', { name: /pronunciar en ruso/i }));

    expect(screen.getByText(/no reconoce la voz/i)).toBeInTheDocument();
  });

  it('entrega la transcripción y permite reintentar', () => {
    const onResultado = jest.fn();
    render(<Microfono onResultado={onResultado} />);

    fireEvent.click(screen.getByRole('button', { name: /pronunciar en ruso/i }));
    expect(instancias[0].lang).toBe('ru-RU');
    expect(instancias[0].start).toHaveBeenCalled();

    act(() => {
      instancias[0].onresult({ results: [[{ transcript: 'привет' }]] });
    });

    expect(onResultado).toHaveBeenCalledWith('привет');
    expect(screen.getByText('привет')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('explica el permiso denegado sin lanzar errores', () => {
    const onError = jest.fn();
    render(<Microfono onError={onError} />);

    fireEvent.click(screen.getByRole('button', { name: /pronunciar en ruso/i }));
    act(() => {
      instancias[0].onerror({ error: 'not-allowed' });
    });

    expect(screen.getByText(/no diste permiso al micrófono/i)).toBeInTheDocument();
    expect(onError).toHaveBeenCalled();
  });

  it('reintenta un fallo de servicio sin decir falsamente que no hay red', () => {
    render(<Microfono />);

    fireEvent.click(screen.getByRole('button', { name: /pronunciar en ruso/i }));
    act(() => {
      instancias[0].onerror({ error: 'network' });
    });
    expect(screen.getByText(/reintentando/i)).toBeInTheDocument();

    act(() => {
      instancias[0].onend();
    });
    expect(instancias).toHaveLength(2);
    expect(instancias[1].start).toHaveBeenCalled();

    act(() => {
      instancias[1].onerror({ error: 'network' });
    });
    expect(screen.getByText(/servicio de voz del navegador no respondió/i)).toBeInTheDocument();
    expect(screen.queryByText(/no detectamos conexión/i)).not.toBeInTheDocument();
  });
});
