/**
 * Cliente HTTP centralizado para la API de Unifacturas.
 *
 * - Lee NEXT_PUBLIC_API_URL (default http://localhost:3001).
 * - Adjunta Authorization: Bearer <token> en cada petición si existe token.
 * - Lanza ApiError con el mensaje devuelto por la API en caso de respuesta no-ok.
 */

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const TOKEN_KEY = "uf_access_token";

// ── Token helpers (solo se ejecutan en el browser) ──────────────────────────

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

// ── Error tipado ─────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ── Función base ─────────────────────────────────────────────────────────────

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getToken();

  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });

  if (!res.ok) {
    let message = `Error ${res.status}`;
    let data: unknown;
    try {
      data = await res.json();
      if (
        data &&
        typeof data === "object" &&
        "message" in data
      ) {
        const raw = (data as { message: string | string[] }).message;
        message = Array.isArray(raw) ? raw.join(", ") : raw;
      }
    } catch {
      // respuesta no-JSON: usa mensaje por defecto
    }
    throw new ApiError(res.status, message, data);
  }

  // 204 No Content
  if (res.status === 204) return undefined as T;

  return res.json() as Promise<T>;
}

// ── Métodos exportados ───────────────────────────────────────────────────────

export const api = {
  get<T>(path: string): Promise<T> {
    return request<T>(path, { method: "GET" });
  },

  post<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  postForm<T>(path: string, formData: FormData): Promise<T> {
    return request<T>(path, { method: "POST", body: formData });
  },

  patch<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method: "PATCH",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  delete<T>(path: string): Promise<T> {
    return request<T>(path, { method: "DELETE" });
  },
};

// ── Tipos de respuesta de la API ─────────────────────────────────────────────

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

export interface AuthCompany {
  id: string;
  name: string;
  legalName: string;
  taxId: string;
  role?: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
  companies: AuthCompany[];
}

export interface RegisterResponse {
  accessToken: string;
  user: AuthUser;
  company: AuthCompany;
}

export interface MeResponse {
  id: string;
  email: string;
  fullName: string;
  activeCompany: AuthCompany | null;
}

export interface FiscalConfig {
  hasCsd: boolean;
  csdSerialNumber: string | null;
  csdValidUntil: string | null;
  mode: "SANDBOX" | "PRODUCTION";
  timbresBalance: number;
  primaryColor: string;
  logoUrl: string | null;
  headerText: string | null;
}

export interface CsdUploadResponse {
  hasCsd: true;
  csdSerialNumber: string;
  csdValidUntil: string;
}
