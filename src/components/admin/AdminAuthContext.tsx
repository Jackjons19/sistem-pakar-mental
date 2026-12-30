import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  getAdminRepository,
  type AdminRepository,
  type AdminUserSession,
} from '../../lib/adminRepository';

interface AdminAuthContextValue {
  repository: AdminRepository;
  session: AdminUserSession | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const repository = getAdminRepository();
  const [session, setSession] = useState<AdminUserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    repository
      .getSession()
      .then((current) => {
        if (!cancelled) {
          setSession(current);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSession(null);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  const login = useCallback(
    async (email: string, password: string) => {
      const next = await repository.login(email, password);
      setSession(next);
    },
    [repository]
  );

  const logout = useCallback(async () => {
    await repository.logout();
    setSession(null);
  }, [repository]);

  return (
    <AdminAuthContext.Provider
      value={{ repository, session, loading, login, logout }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth harus digunakan di dalam AdminAuthProvider.');
  }
  return ctx;
}
