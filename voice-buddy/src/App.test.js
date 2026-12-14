import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import App from './App';

jest.mock('./config/firebaseConfig', () => ({ auth: {}, googleProvider: {}, db: {} }));
jest.mock('./config/gemini', () => jest.fn());
jest.mock('./config/firestoreService', () => ({}));
jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(),
  onAuthStateChanged: jest.fn(),
  signOut: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  updateProfile: jest.fn(),
}));

beforeEach(() => {
  getAuth.mockReturnValue({ currentUser: null });
  onAuthStateChanged.mockImplementation((auth, callback) => {
    callback(null);
    return () => {};
  });
});

test('shows the sign-up screen', () => {
  window.history.pushState({}, '', '/');
  render(<App />);
  expect(screen.getByText('Sign in with Google')).toBeInTheDocument();
});

test('redirects a signed-out visitor from /chat to the sign-up screen', () => {
  window.history.pushState({}, '', '/chat');
  render(<App />);
  expect(window.location.pathname).toBe('/');
  expect(screen.getByText('Sign in with Google')).toBeInTheDocument();
});

test('saves the name from the sign-up form to the account', async () => {
  const user = { uid: 'u1' };
  createUserWithEmailAndPassword.mockResolvedValue({ user });
  updateProfile.mockResolvedValue();
  window.history.pushState({}, '', '/');
  render(<App />);
  const type = (placeholder, value) =>
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
  type('Name', '  Asha  ');
  type('Email Address', 'someone@example.com');
  type('Password', 'secret123');
  fireEvent.click(screen.getAllByRole('button', { name: 'Sign Up' })[1]);
  await waitFor(() => expect(updateProfile).toHaveBeenCalledWith(user, { displayName: 'Asha' }));
});
