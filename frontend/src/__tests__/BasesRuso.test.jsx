import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HerramientasRuso from '../paginas/HerramientasRuso';

describe('Bases del idioma', () => {
  it('usa el nuevo nombre y señala dónde están ahora las flashcards', () => {
    render(
      <MemoryRouter>
        <HerramientasRuso />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Bases del idioma' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /estudiar → flashcards/i })).toHaveAttribute(
      'href',
      '/estudiar/flashcards',
    );
  });
});
