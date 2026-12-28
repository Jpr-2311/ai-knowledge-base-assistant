import { useAuth } from '../auth/AuthContext';

// Placeholder until the documents and dashboard screens are built.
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
      <p className="mt-6">Signed in as {user?.name} ({user?.email}).</p>
    </main>
  );
}
