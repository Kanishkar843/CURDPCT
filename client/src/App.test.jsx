import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from './auth';
import App from './App';
afterEach(cleanup);
it('redirects unauthenticated visitors to login', () => {
  render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  expect(
    screen.queryByRole('heading', { name: 'Let’s make things happen.' }),
  ).not.toBeInTheDocument();
});
