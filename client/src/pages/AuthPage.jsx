import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';

export default function AuthPage({ register = false }) {
  const { session, login, notice } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (session) return <Navigate to="/" replace />;
  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      login(
        await api(`/auth/${register ? 'register' : 'login'}`, {
          method: 'POST',
          body: { email, password },
        }),
      );
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-layout">
      <section className="auth-story">
        <p className="eyebrow">A LITTLE CLARITY, EVERY DAY</p>
        <h1>
          Make room for
          <br />
          what matters.
        </h1>
        <p>
          Capture the next step. Keep your focus.
          <br />
          Move through your day with a clearer head.
        </p>
        <div className="story-note">
          <span aria-hidden="true">✓</span>
          <div>
            <strong>Your own space to get things done.</strong>
            <p>Simple tasks. Clear priorities. Steady progress.</p>
          </div>
        </div>
      </section>
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">YOUR PERSONAL WORKSPACE</p>
        <h2 id="auth-title">{register ? 'Start with a clean slate.' : 'Welcome back.'}</h2>
        <p className="muted">
          {register
            ? 'Create an account and give your plans a place.'
            : 'A little focus goes a long way. Let’s get started.'}
        </p>
        {notice && (
          <p role="status" className="notice">
            {notice}
          </p>
        )}
        <form onSubmit={submit}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            minLength={12}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="password-help"
          />
          <p id="password-help" className="field-hint">
            At least 12 characters; at most 72 UTF-8 bytes.
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button primary full" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          {register ? 'Already have an account?' : 'New to Taskwell?'}{' '}
          <Link to={register ? '/login' : '/register'}>
            {register ? 'Log in' : 'Create an account'}
          </Link>
        </p>
        <p className="session-note">For your privacy, refreshing this page ends your session.</p>
      </section>
    </main>
  );
}
