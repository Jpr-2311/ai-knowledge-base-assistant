import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/documents', label: 'Documents' },
  { to: '/history', label: 'History' },
];

/** Header and navigation shared by every signed-in page. */
export function Layout() {
  const { user, logout } = useAuth();
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Knowledge Base Assistant</h1>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-600">{user?.name}</span>
          <button onClick={logout} className="rounded-lg border border-slate-300 px-3 py-1">
            Log out
          </button>
        </div>
      </header>
      <nav className="mt-4 flex gap-1 border-b border-slate-200">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end
            className={({ isActive }) =>
              `border-b-2 px-3 py-2 text-sm font-medium ${
                isActive ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-600'
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </main>
  );
}
