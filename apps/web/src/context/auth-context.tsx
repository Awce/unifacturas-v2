"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  api,
  ApiError,
  clearToken,
  getToken,
  setToken,
  type AuthCompany,
  type AuthUser,
  type LoginResponse,
  type MeResponse,
  type RegisterResponse,
} from "@/lib/api";

// ── Tipos ────────────────────────────────────────────────────────────────────

interface AuthState {
  user: AuthUser | null;
  activeCompany: AuthCompany | null;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  login(email: string, password: string): Promise<void>;
  register(data: RegisterPayload): Promise<void>;
  logout(): void;
}

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  companyName: string;
  legalName: string;
  taxId: string;
  taxRegime: string;
  postalCode: string;
}

// ── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const [state, setState] = useState<AuthState>({
    user: null,
    activeCompany: null,
    isLoading: true,
  });

  // Hidrata sesión al montar si hay token guardado
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setState({ user: null, activeCompany: null, isLoading: false });
      return;
    }

    api
      .get<MeResponse>("/auth/me")
      .then((me) => {
        setState({
          user: { id: me.id, email: me.email, fullName: me.fullName },
          activeCompany: me.activeCompany,
          isLoading: false,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) {
          clearToken();
        }
        setState({ user: null, activeCompany: null, isLoading: false });
        router.replace("/login");
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api.post<LoginResponse>("/auth/login", {
        email,
        password,
      });
      setToken(data.accessToken);
      const primary = data.companies[0] ?? null;
      setState({
        user: data.user,
        activeCompany: primary,
        isLoading: false,
      });
      router.push("/dashboard");
    },
    [router],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const data = await api.post<RegisterResponse>("/auth/register", payload);
      setToken(data.accessToken);
      setState({
        user: data.user,
        activeCompany: { ...data.company, role: "OWNER" },
        isLoading: false,
      });
      router.push("/dashboard");
    },
    [router],
  );

  const logout = useCallback(() => {
    clearToken();
    setState({ user: null, activeCompany: null, isLoading: false });
    router.push("/login");
  }, [router]);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  }
  return ctx;
}
