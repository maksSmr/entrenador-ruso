import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PracticaOrden from '../organismos/PracticaOrden';
import { enviarResultadoOrden } from '../servicios/api';
import { claveResultadoOrden, PALABRAS_PARA_ORDENAR } from '../utilidades/ejerciciosOrden';

jest.mock('../utilidades/audio', () => ({
  hablar: () => ({ ok: true, mensaje: 'Reproduciendo' }),
  detenerAudio: jest.fn(),
}));

jest.mock('../servicios/api', () => ({
  enviarResultadoOrden: jest.fn(),
}));

const respuestaXP = {
  xp_ganado: 60,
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

function completarRonda() {
  for (const { esperada } of PALABRAS_PARA_ORDENAR) {
    for (const letra of esperada) pulsarFicha(letra);
    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
  }
}

describe('práctica de ordenación', () => {
  it('forma una palabra rusa y da feedback inmediato', () => {
    render(<PracticaOrden modo="letras" />);

    expect(screen.getByText(/ordena las letras/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /pronunciar/i })).not.toBeInTheDocument();
    pulsarFicha('м');
    pulsarFicha('а');
    pulsarFicha('м');
    pulsarFicha('а');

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
    pulsarFicha('к');
    pulsarFicha('н');
    pulsarFicha('и');
    pulsarFicha('г');
    pulsarFicha('а');

    fireEvent.click(screen.getByRole('button', { name: 'Comprobar respuesta' }));
    expect(screen.getByText(/correcto/i)).toBeInTheDocument();
  });

  it('registra y muestra el XP al terminar la ronda', async () => {
    render(<PracticaOrden modo="letras" token="token-alumno" />);

    completarRonda();

    await waitFor(() => expect(enviarResultadoOrden).toHaveBeenCalledTimes(1));
    expect(enviarResultadoOrden).toHaveBeenCalledWith(
      expect.objectContaining({
        modo: 'letras',
        aciertos: 4,
        total: 4,
        clave: expect.stringMatching(/^letras-[0-9a-f]{8}$/),
      }),
      'token-alumno',
    );
    expect(screen.getByText(/XP ganados: 60/)).toBeInTheDocument();
    expect(screen.getByText(/Nivel: 2 · Racha: 6 · Total: 150/)).toBeInTheDocument();
  });

  it('no vuelve a pedir XP al repetir una ronda ya completada', async () => {
    render(<PracticaOrden modo="letras" token="token-alumno" />);

    completarRonda();
    await waitFor(() => expect(enviarResultadoOrden).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByRole('button', { name: 'Practicar de nuevo' }));
    completarRonda();

    await waitFor(() =>
      expect(screen.getByText(/ya tenía XP registrado/i)).toBeInTheDocument(),
    );
    expect(enviarResultadoOrden).toHaveBeenCalledTimes(1);
  });

  it('la clave de XP no depende del orden en que lleguen los ejercicios', () => {
    const original = claveResultadoOrden('letras', PALABRAS_PARA_ORDENAR);
    const barajada = claveResultadoOrden('letras', [...PALABRAS_PARA_ORDENAR].reverse());

    expect(original).toBe(barajada);
    expect(original).toMatch(/^letras-[0-9a-f]{8}$/);
  });
});
