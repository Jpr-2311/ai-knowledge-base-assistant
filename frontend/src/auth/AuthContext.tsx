import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, tokenStore } from '../api/client';

type User = { id: string; name: string; email: string };
type AuthResponse = { token: string; user: User };

type AuthValue = {
  user: User | null;
  loading: boolean;
  notice: string;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));
  const [notice, setNotice] = useState('');

  const logout = () => {
    tokenStore.clear();
    setUser(null);
  };

  useEffect(() => {
    const onForcedLogout = (event: Event) => {
      logout();
      setNotice((event as CustomEvent<string>).detail);
    };
    window.addEventListener('auth:logout', onForcedLogout);

    // After a page refresh, use the saved token to load the user again.
    if (tokenStore.get()) {
      api<{ user: User }>('/me')
        .then((data) => setUser(data.user))
        .catch((error: ApiError) => setNotice(error.message))
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener('auth:logout', onForcedLogout);
  }, []);

  const start = async (path: string, body: object) => {
    const data = await api<AuthResponse>(path, body);
    tokenStore.set(data.token);
    setNotice('');
    setUser(data.user);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        notice,
        logout,
        login: (email, password) => start('/login', { email, password }),
        signup: (name, email, password) => start('/signup', { name, email, password }),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
