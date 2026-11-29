import { fireEvent, render, screen } from '@testing-library/react';
import PracticaOrden from '../organismos/PracticaOrden';

jest.mock('../utilidades/audio', () => ({
  hablar: () => ({ ok: true, mensaje: 'Reproduciendo' }),
}));

function pulsarFicha(texto) {
  fireEvent.click(screen.getAllByRole('button', { name: texto })[0]);
}

describe('práctica de ordenación', () => {
  it('forma una palabra rusa y da feedback inmediato', () => {
    render(<PracticaOrden modo="letras" />);

    expect(screen.getByText(/ordena las letras/i)).toBeInTheDocument();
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
});
