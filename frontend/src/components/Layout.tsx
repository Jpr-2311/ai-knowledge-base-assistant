import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ChatWidget } from './ChatWidget';
import { Icon, type IconName } from './Icon';

const links: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/documents', label: 'Documents', icon: 'document' },
  { to: '/history', label: 'History', icon: 'history' },
];

const COLLAPSE_KEY = 'sidebarCollapsed';
const iconButton = 'rounded-lg p-2 hover:bg-white/10';

/**
 * Sidebar layout shared by every signed-in page.
 * Desktop: the sidebar can collapse to icons. Mobile: it slides in from a menu button.
 */
export function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === 'true');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => localStorage.setItem(COLLAPSE_KEY, String(collapsed)), [collapsed]);
  // Close the mobile menu after moving to another page.
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Collapsing only applies from the md breakpoint up.
  const hideWhenCollapsed = collapsed ? 'md:hidden' : '';
  const centerWhenCollapsed = collapsed ? 'md:justify-center' : '';

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-black px-3 py-2 text-white md:hidden">
        <button onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen} className={iconButton}>
          <Icon name="menu" />
        </button>
        <span className="font-semibold">Knowledge Base</span>
      </header>

      {menuOpen && <div onClick={() => setMenuOpen(false)} className="fixed inset-0 z-20 bg-black/50 md:hidden" />}

      <aside
        className={`fixed inset-y-0 left-0 z-20 flex w-64 flex-col bg-black p-3 text-white transition-all md:visible md:translate-x-0 ${
          menuOpen ? 'translate-x-0' : 'invisible -translate-x-full'
        } ${collapsed ? 'md:w-20' : 'md:w-60'}`}
      >
        <div className={`flex items-center justify-between gap-2 px-1 pb-6 ${centerWhenCollapsed}`}>
          <span className={`truncate px-2 font-semibold ${hideWhenCollapsed}`}>Knowledge Base</span>
          <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className={`${iconButton} md:hidden`}>
            <Icon name="close" />
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`${iconButton} hidden md:block`}
          >
            <Icon name={collapsed ? 'expand' : 'collapse'} />
          </button>
        </div>

        <nav className="space-y-1">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              title={link.label}
              aria-label={link.label}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${centerWhenCollapsed} ${
                  isActive ? 'bg-white/15 font-medium text-white' : 'text-gray-400 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon name={link.icon} />
              <span className={hideWhenCollapsed}>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2 border-t border-white/15 pt-3">
          <div className={`flex items-center gap-3 px-2 ${centerWhenCollapsed}`} title={user?.email}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white font-semibold text-black uppercase">
              {user?.name.charAt(0)}
            </span>
            <div className={`min-w-0 ${hideWhenCollapsed}`}>
              <p className="truncate text-sm font-medium">{user?.name}</p>
              <p className="truncate text-xs text-gray-400">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Log out"
            aria-label="Log out"
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-white/10 hover:text-white ${centerWhenCollapsed}`}
          >
            <Icon name="logout" />
            <span className={hideWhenCollapsed}>Log out</span>
          </button>
        </div>
      </aside>

      <div className={`transition-all ${collapsed ? 'md:pl-20' : 'md:pl-60'}`}>
        <main className="mx-auto max-w-4xl p-4 pb-24 sm:p-8 sm:pb-24">
          <Outlet />
        </main>
      </div>
      <ChatWidget />
    </div>
  );
}
