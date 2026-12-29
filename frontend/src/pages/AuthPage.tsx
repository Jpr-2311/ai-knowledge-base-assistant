import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const inputClass =
  'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-black focus:outline-none';

/** One form for both login and signup. */
export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { user, notice, login, signup } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '');
    setError('');
    setBusy(true);
    try {
      if (isSignup) await signup(value('name'), value('email'), value('password'));
      else await login(value('email'), value('password'));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-lg">
        <h1 className="text-xl font-semibold">{isSignup ? 'Create an account' : 'Log in'}</h1>
        {notice && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{notice}</p>}
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {isSignup && (
          <label className="block text-sm font-medium">
            Name
            <input name="name" required minLength={2} autoComplete="name" className={inputClass} />
          </label>
        )}
        <label className="block text-sm font-medium">
          Email
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={isSignup ? 8 : undefined}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            className={inputClass}
          />
        </label>
        <button disabled={busy} className="w-full rounded-lg bg-black py-2 font-medium text-white disabled:opacity-60">
          {busy ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
        </button>
        <p className="text-center text-sm text-gray-600">
          {isSignup ? 'Already have an account?' : 'New here?'}{' '}
          <Link className="text-black underline" to={isSignup ? '/login' : '/signup'}>
            {isSignup ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </form>
    </main>
  );
}
