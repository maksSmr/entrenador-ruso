import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PracticaOrden from '../organismos/PracticaOrden';
import { enviarResultadoOrden } from '../servicios/api';
import {
  claveResultadoEjercicio,
  claveResultadoOrden,
  PALABRAS_PARA_ORDENAR,
} from '../utilidades/ejerciciosOrden';

jest.mock('../utilidades/audio', () => ({
  hablar: () => ({ ok: true, mensaje: 'Reproduciendo' }),
  detenerAudio: jest.fn(),
}));

jest.mock('../servicios/api', () => ({
  enviarResultadoOrden: jest.fn(),
}));

const respuestaXP = {
  xp_ganado: 10,
  xp_total: 150,
  racha: 6,
  nivel: 2,
  ya_premiado: false,
};

beforeEach(() => {
  enviarResultadoOrden.mockReset().mockResolvedValue(respuestaXP);
});

function pulsarFicha(texto) {
  fireEvent.click(screen.getAllByRole('button', { name: texto })[0]);
}

function resolverEjercicio(item) {
  for (const letra of item.esperada) pulsarFicha(letra);
  fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
}

function completarRonda(desde = 0) {
  for (const item of PALABRAS_PARA_ORDENAR.slice(desde)) resolverEjercicio(item);
}

describe('práctica de ordenación', () => {
  it('forma una palabra rusa y da feedback inmediato', () => {
    render(<PracticaOrden modo="letras" />);

    expect(screen.getByText(/ordena las letras/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /pronunciar/i })).not.toBeInTheDocument();
    for (const letra of 'мама') pulsarFicha(letra);

    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));
    expect(screen.getByText(/correcto/i)).toBeInTheDocument();
    expect(screen.getByText(/1 aciertos/i)).toBeInTheDocument();
  });

  it('pide usar todas las fichas antes de comprobar', () => {
    render(<PracticaOrden modo="letras" />);

    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));
    expect(screen.getByText(/usa todas las letras/i)).toBeInTheDocument();
  });

  it('forma una oración rusa y avanza al siguiente ejercicio', () => {
    render(<PracticaOrden modo="palabras" />);

    expect(screen.getByText(/ordena las palabras/i)).toBeInTheDocument();
    pulsarFicha('Я');
    pulsarFicha('учу');
    pulsarFicha('русский');
    pulsarFicha('язык.');

    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));
    expect(screen.getByText(/correcto/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText(/ejercicio 2 de 4/i)).toBeInTheDocument();
  });

  it('forma palabras con el material de las clases', () => {
    render(
      <PracticaOrden
        modo="letras"
        tarjetas={[{ id: 't1', palabra: 'книга', traduccion: 'libro' }]}
      />,
    );

    expect(screen.getByText(/con palabras y frases de tus clases/i)).toBeInTheDocument();
    for (const letra of 'книга') pulsarFicha(letra);

    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));
    expect(screen.getByText(/correcto/i)).toBeInTheDocument();
  });

  it('registra el XP de cada acierto en cuanto se comprueba', async () => {
    render(<PracticaOrden modo="letras" token="token-alumno" />);

    for (const letra of PALABRAS_PARA_ORDENAR[0].esperada) pulsarFicha(letra);
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));

    await waitFor(() => expect(enviarResultadoOrden).toHaveBeenCalledTimes(1));
    expect(enviarResultadoOrden).toHaveBeenCalledWith(
      expect.objectContaining({
        modo: 'letras',
        aciertos: 1,
        total: 4,
        clave: expect.stringMatching(/^letras-ej-[0-9a-f]{8}$/),
      }),
      'token-alumno',
    );
    expect(screen.getByText(/\+10 XP registrados por este acierto/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    completarRonda(1);
    await waitFor(() => expect(enviarResultadoOrden).toHaveBeenCalledTimes(4));
    expect(screen.getByText(/XP ganados con tus respuestas: 40/i)).toBeInTheDocument();
  });

  it('no envía XP por una respuesta incorrecta', () => {
    render(<PracticaOrden modo="letras" token="token-alumno" />);

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    for (const letra of PALABRAS_PARA_ORDENAR[1].desordenadas) pulsarFicha(letra);
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));

    expect(screen.getByText(/✗/)).toBeInTheDocument();
    expect(enviarResultadoOrden).not.toHaveBeenCalled();
  });

  it('permite reintentar el XP si falla el registro de un acierto', async () => {
    enviarResultadoOrden
      .mockRejectedValueOnce(new Error('sin red'))
      .mockResolvedValue(respuestaXP);
    render(<PracticaOrden modo="letras" token="token-alumno" />);

    for (const letra of 'мама') pulsarFicha(letra);
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));

    expect(await screen.findByText(/no se pudo registrar el XP/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar XP' }));
    expect(await screen.findByText(/\+10 XP registrados por este acierto/i)).toBeInTheDocument();
    expect(enviarResultadoOrden).toHaveBeenCalledTimes(2);
  });

  it('no vuelve a pedir XP al repetir una ronda ya completada', async () => {
    render(<PracticaOrden modo="letras" token="token-alumno" />);

    completarRonda();
    await waitFor(() => expect(enviarResultadoOrden).toHaveBeenCalledTimes(4));

    fireEvent.click(screen.getByRole('button', { name: 'Practicar de nuevo' }));
    completarRonda();

    await waitFor(() =>
      expect(screen.getByText(/repetir un ejercicio ya premiado no suma puntos/i)).toBeInTheDocument(),
    );
    expect(enviarResultadoOrden).toHaveBeenCalledTimes(4);
  });

  it('la clave de cada ejercicio es estable y distinta de la de la ronda', () => {
    const item = PALABRAS_PARA_ORDENAR[0];
    const clave = claveResultadoEjercicio('letras', item);

    expect(clave).toBe(claveResultadoEjercicio('letras', { esperada: 'мама' }));
    expect(clave).not.toBe(claveResultadoOrden('letras', PALABRAS_PARA_ORDENAR));
    expect(clave).toMatch(/^letras-ej-[0-9a-f]{8}$/);
  });

  it('la clave de la ronda no depende del orden en que lleguen los ejercicios', () => {
    const original = claveResultadoOrden('letras', PALABRAS_PARA_ORDENAR);
    const barajada = claveResultadoOrden('letras', [...PALABRAS_PARA_ORDENAR].reverse());

    expect(original).toBe(barajada);
    expect(original).toMatch(/^letras-[0-9a-f]{8}$/);
  });
});
