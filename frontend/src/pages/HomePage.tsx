import { useAuth } from '../auth/AuthContext';
import { Documents } from '../components/Documents';

export function HomePage() {
  const { user, logout } = useAuth();
  return (
    <main className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Knowledge Base Assistant</h1>
        <button onClick={logout} className="rounded-lg border border-slate-300 px-3 py-1 text-sm">
          Log out
        </button>
      </header>
      <p className="mt-2 text-sm text-slate-600">Signed in as {user?.name}</p>
      <Documents />
    </main>
  );
}
