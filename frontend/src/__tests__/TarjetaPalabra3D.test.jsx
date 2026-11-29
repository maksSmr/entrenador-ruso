import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import TarjetaPalabra from '../moleculas/TarjetaPalabra';

const tarjeta = { palabra: 'мама', transliteracion: 'mama', traduccion: 'mamá' };

function TarjetaControlada() {
  const [volteada, setVolteada] = useState(false);
  return (
    <TarjetaPalabra
      tarjeta={tarjeta}
      volteada={volteada}
      interactiva
      onVoltear={() => setVolteada((valor) => !valor)}
    />
  );
}

describe('tarjeta con giro 3D', () => {
  it('oculta la traducción hasta que se voltea', () => {
    render(<TarjetaControlada />);

    const cara = screen.getByRole('button', { name: /tarjeta: мама/i });
    expect(cara).not.toHaveClass('tarjeta-palabra--volteada');
    expect(screen.queryByText('mamá')).not.toBeInTheDocument();

    fireEvent.click(cara);

    expect(cara).toHaveClass('tarjeta-palabra--volteada');
    expect(screen.getByText('mamá')).toBeInTheDocument();
  });

  it('mantiene palabra y traducción juntas en el listado', () => {
    render(<TarjetaPalabra tarjeta={tarjeta} />);

    expect(screen.getByText('мама')).toBeInTheDocument();
    expect(screen.getByText('mamá')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /tarjeta: мама/i })).not.toBeInTheDocument();
  });

  it('no voltea la tarjeta al usar el teclado dentro del botón de audio', () => {
    render(<TarjetaControlada />);

    const audio = screen.getByRole('button', { name: /escuchar мама/i });
    fireEvent.keyDown(audio, { key: 'Enter' });

    expect(screen.getByRole('button', { name: /tarjeta: мама/i })).not.toHaveClass(
      'tarjeta-palabra--volteada',
    );
    expect(screen.queryByText('mamá')).not.toBeInTheDocument();
  });
});
