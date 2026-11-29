import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HerramientasRuso from '../paginas/HerramientasRuso';

const mockMaterialClase = jest.fn();

jest.mock('../hooks/useMaterialClase', () => ({
  __esModule: true,
  default: (...argumentos) => mockMaterialClase(...argumentos),
}));

beforeEach(() => {
  mockMaterialClase.mockReset().mockReturnValue({
    tarjetas: [],
    cargando: false,
    error: '',
    recargar: jest.fn(),
  });
});

function renderBases() {
  return render(
    <MemoryRouter>
      <HerramientasRuso />
    </MemoryRouter>,
  );
}

describe('Bases del idioma', () => {
  it('usa el nuevo nombre y señala dónde están ahora las flashcards', () => {
    renderBases();

    expect(screen.getByRole('heading', { level: 1, name: 'Bases del idioma' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /estudiar → flashcards/i })).toHaveAttribute(
      'href',
      '/estudiar/flashcards',
    );
  });

  it('muestra la palabra base en su marco y cae a ejemplos sin tarjetas', () => {
    renderBases();

    expect(screen.getByText('привет')).toHaveClass('palabra-marco');
    expect(screen.getByText(/ejemplos del curso base/i)).toBeInTheDocument();
    expect(screen.getByText('Здравствуйте!')).toBeInTheDocument();
  });

  it('usa palabras y frases de las clases cuando hay tarjetas', () => {
    mockMaterialClase.mockReturnValue({
      tarjetas: [
        {
          id: 't1',
          palabra: 'привет',
          traduccion: 'hola',
          ejemplo_ruso: 'Привет!',
          ejemplo_traduccion: '¡Hola!',
        },
      ],
      cargando: false,
      error: '',
      recargar: jest.fn(),
    });
    renderBases();

    expect(screen.getByText(/tomadas de tus clases/i)).toBeInTheDocument();
    expect(screen.getByText('Привет!')).toBeInTheDocument();
    expect(screen.getByText('hola')).toBeInTheDocument();
  });
});
