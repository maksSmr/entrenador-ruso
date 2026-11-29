import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AdminPanel from '../paginas/AdminPanel';

const mockPanelAdmin = jest.fn();

jest.mock('../hooks/useAutenticacion', () => ({
  useAutenticacion: () => ({
    token: 'token-de-admin',
    usuario: { rol: 'admin', nombre: 'Admin' },
  }),
}));

jest.mock('../servicios/api', () => ({
  panelAdmin: (...argumentos) => mockPanelAdmin(...argumentos),
}));

beforeEach(() => {
  mockPanelAdmin.mockReset().mockResolvedValue({
    usuarios: 9,
    maestros: 2,
    alumnos: 6,
    cursos: 4,
    lecciones: 8,
    tarjetas: 30,
    planes_pro: 1,
    respuestas_repaso: 12,
    resultados_quiz: 5,
    usuarios_recientes: [
      { id: 6, nombre: 'Admin', email: 'admin@ejemplo.es', rol: 'admin', creado_en: '2026-11-29T10:00:00Z' },
    ],
  });
});

describe('panel exclusivo de administración', () => {
  it('muestra métricas globales y las cuentas recientes', async () => {
    render(
      <MemoryRouter>
        <AdminPanel />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /panel de administración/i })).toBeInTheDocument();
    expect(screen.getByText('admin@ejemplo.es')).toBeInTheDocument();
    expect(screen.getByText('Tarjetas')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(mockPanelAdmin).toHaveBeenCalledWith('token-de-admin');
  });

  it('ofrece reintentar si la API falla', async () => {
    mockPanelAdmin.mockRejectedValue(new Error('Sin permisos'));
    render(
      <MemoryRouter>
        <AdminPanel />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/sin permisos/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});
