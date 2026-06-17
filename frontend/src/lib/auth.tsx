// ============================================================
// FILE: frontend/src/lib/auth.tsx  (REPLACED — no more Supabase)
// ============================================================
// Drop-in replacement for the previous Supabase-based auth context.
// API surface is intentionally the same so other components
// (Navbar, Login, Signup, Dashboard, MyImages) keep working.
// ============================================================

import {
  useEffect,
  useState,
  useCallback,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import {
  fetchMe,
  login as apiLogin,
  signup as apiSignup,
  logout as apiLogout,
  getToken,
  type User as ApiUser,
} from "@/lib/api";

// Shape kept similar to the old Supabase user so existing JSX
// (e.g. user.user_metadata?.name) doesn't crash.
export interface AppUser {
  id: string;
  email: string;
  user_metadata: { name?: string };
}

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function adapt(u: ApiUser): AppUser {
  return {
    id: u.id,
    email: u.email,
    user_metadata: { name: u.name },
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount: if a token exists, validate it
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchMe()
      .then((u) => setUser(adapt(u)))
      .catch(() => {
        // bad/expired token — clear it
        apiLogout();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { user: u } = await apiLogin({ email, password });
    setUser(adapt(u));
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      const { user: u } = await apiSignup({ name, email, password });
      setUser(adapt(u));
    },
    [],
  );

  const signOut = useCallback(async () => {
    apiLogout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}