import { render, screen } from '@testing-library/react';
import App from './App';

test('renderiza o cabeçalho da barbearia e o link de login', () => {
  render(<App />);
  expect(screen.getAllByText(/Barbearia Fah Cortes/i).length).toBeGreaterThan(0);
  expect(screen.getByText(/Fazer Login/i)).toBeInTheDocument();
});
