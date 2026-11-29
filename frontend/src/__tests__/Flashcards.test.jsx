import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Flashcards from '../paginas/Flashcards';

const mockListarMisCursos = jest.fn();
const mockListarLecciones = jest.fn();
const mockListarTarjetas = jest.fn();

jest.mock('../hooks/useAutenticacion', () => ({
  useAutenticacion: () => ({ token: 'token-de-prueba', usuario: { rol: 'alumno' } }),
}));

jest.mock('../servicios/api', () => ({
  listarMisCursos: (...argumentos) => mockListarMisCursos(...argumentos),
  listarLecciones: (...argumentos) => mockListarLecciones(...argumentos),
  listarTarjetas: (...argumentos) => mockListarTarjetas(...argumentos),
  responderRepaso: jest.fn(),
}));

beforeEach(() => {
  mockListarMisCursos.mockReset().mockResolvedValue([{ id: '11', nombre: 'Ruso A1' }]);
  mockListarLecciones.mockReset().mockResolvedValue([{ id: '21', titulo: 'Alfabeto' }]);
  mockListarTarjetas.mockReset().mockResolvedValue([
    { id: 't1', palabra: 'мама', traduccion: 'mamá' },
    { id: 't2', palabra: 'папа', traduccion: 'papá' },
  ]);
});

function renderFlashcards() {
  return render(
    <MemoryRouter>
      <Flashcards />
    </MemoryRouter>,
  );
}

describe('flashcards centralizadas en Estudiar', () => {
  it('reúne las tarjetas de los cursos del alumno', async () => {
    renderFlashcards();

    expect(await screen.findByText('мама')).toBeInTheDocument();
    expect(screen.getByText(/tarjeta 1 de 2/i)).toBeInTheDocument();

    await waitFor(() => expect(mockListarLecciones).toHaveBeenCalledWith('11', 'token-de-prueba'));
    expect(mockListarTarjetas).toHaveBeenCalledWith('21', 'token-de-prueba');
  });

  it('ofrece volver a Estudiar cuando no hay tarjetas', async () => {
    mockListarMisCursos.mockResolvedValue([]);
    renderFlashcards();

    expect(await screen.findByText(/todavía no hay tarjetas/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /volver a estudiar/i })).toHaveAttribute('href', '/estudiar');
  });
});
