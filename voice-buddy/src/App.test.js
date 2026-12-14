import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

const reply = (status, body) =>
  Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

beforeEach(() => {
  global.fetch = jest.fn((url) =>
    url === '/api/auth/me' ? reply(200, { user: null }) : reply(401, { error: 'Incorrect email or password.' })
  );
});

test('redirects a signed-out visitor from /chat to the sign-up screen', async () => {
  window.history.pushState({}, '', '/chat');
  render(<App />);
  expect(await screen.findByPlaceholderText('Email Address')).toBeInTheDocument();
  expect(window.location.pathname).toBe('/');
});

test('shows the error the server sends back', async () => {
  window.history.pushState({}, '', '/');
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Login' }));
  fireEvent.change(screen.getByPlaceholderText('Email Address'), { target: { value: 'a@b.com' } });
  fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'wrong' } });
  fireEvent.click(screen.getAllByRole('button', { name: 'Login' })[1]);
  expect(await screen.findByText('Incorrect email or password.')).toBeInTheDocument();
});
