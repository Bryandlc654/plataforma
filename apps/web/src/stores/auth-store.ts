import { create } from "zustand";
import { persist } from "zustand/middleware";
import { sessionRequest } from "@/lib/session";
import api from "@/lib/api";

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  roles: string[];
  permissions: string[];
}

interface TenantInfo {
  id: string;
  name: string;
  slug: string;
  subdomain?: string;
  /** "shop" (Klibix Shop), "food" (Klibix Food) o "job" (Klibix Job). */
  product?: "shop" | "food" | "job";
  isOwner: boolean;
}

interface AuthState {
  user: User | null;
  tenant: TenantInfo | null;
  tenants: TenantInfo[];
  tenantId: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  hasHydrated: boolean;

  setUser: (user: User) => void;
  ensureSession: () => Promise<boolean>;
  selectTenant: (tenant: TenantInfo) => void;
  clearTenant: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }) => Promise<{ message: string; email: string; requiresVerification: boolean }>;
  startWithEmail: (email: string, product?: "shop" | "food" | "job") => Promise<{ email: string; isNew: boolean }>;
  verifyEmail: (email: string, code: string) => Promise<void>;
  resendVerification: (email: string) => Promise<string>;
  logout: () => void;
  refreshAuth: () => Promise<void>;
  fetchTenants: () => Promise<void>;
}

/** Último negocio elegido: sobrevive al cierre de sesión (solo es un id). */
const LAST_TENANT_KEY = "klibix:last-tenant";

/** Al entrar: el negocio usado la última vez en este navegador; si no, uno propio antes que uno al que lo invitaron. */
function pickTenant(tenants: TenantInfo[]): TenantInfo {
  let lastId: string | null = null;
  try { lastId = localStorage.getItem(LAST_TENANT_KEY); } catch {}
  return tenants.find((t) => t.id === lastId) || tenants.find((t) => t.isOwner) || tenants[0];
}

const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      tenant: null,
      tenants: [],
      tenantId: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      hasHydrated: false,

      setUser: (user: User) => {
        set({ user, isAuthenticated: true });
      },

      ensureSession: async () => {
        if (get().isAuthenticated && get().user) return true;
        try {
          const res: any = await api.get("/auth/me");
          const user = res?.data || res;
          if (!user?.id) throw new Error("Invalid session");
          set({ user, isAuthenticated: true });
          return true;
        } catch {
          set({ user: null, isAuthenticated: false });
          return false;
        }
      },

      selectTenant: (tenant: TenantInfo) => {
        set({ tenant, tenantId: tenant.id });
        try { localStorage.setItem(LAST_TENANT_KEY, tenant.id); } catch {}
      },

      clearTenant: () => {
        set({ tenant: null, tenantId: null });
      },

      login: async (email: string, password: string) => {
        set({ isLoading: true });
        try {
          // Proxy del mismo dominio: el refresh token queda en una cookie httpOnly.
          const response: any = await sessionRequest("login", { email, password });
          const payload = response.data || response;

          set({
            user: payload.user,
            tenants: payload.tenants || [],
            accessToken: payload.accessToken || null,
            refreshToken: null,
            isAuthenticated: true,
          });

          if (typeof document !== "undefined") {
            document.cookie = `auth_session=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
          }

          if (payload.tenants?.length > 0) {
            const firstTenant = pickTenant(payload.tenants);
            set({
              tenant: firstTenant,
              tenantId: firstTenant.id,
            });
          }
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (data) => {
        set({ isLoading: true });
        try {
          const response: any = await api.post("/auth/register", data);
          const payload = response.data || response;

          return {
            message: payload.message || "Revisa tu correo para verificar tu cuenta.",
            email: payload.email || data.email,
            requiresVerification: payload.requiresVerification ?? true,
          };
        } finally {
          set({ isLoading: false });
        }
      },

      startWithEmail: async (email: string, product?: "shop" | "food" | "job") => {
        set({ isLoading: true });
        try {
          // "shop" es el valor por defecto del API: solo se envía el producto cuando no es Shop.
          const response: any = await api.post("/auth/start", product && product !== "shop" ? { email, product } : { email });
          const payload = response.data || response;
          return { email: payload.email || email, isNew: !!payload.isNew };
        } finally {
          set({ isLoading: false });
        }
      },

      verifyEmail: async (email: string, code: string) => {
        set({ isLoading: true });
        try {
          const response: any = await sessionRequest("verify-email", { email, code });
          const payload = response.data || response;

          set({
            user: payload.user,
            tenants: payload.tenants || [],
            accessToken: payload.accessToken || null,
            refreshToken: null,
            isAuthenticated: true,
          });

          if (typeof document !== "undefined") {
            document.cookie = `auth_session=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
          }

          if (payload.tenants?.length > 0) {
            const firstTenant = pickTenant(payload.tenants);
            set({
              tenant: firstTenant,
              tenantId: firstTenant.id,
            });
          }
        } finally {
          set({ isLoading: false });
        }
      },

      resendVerification: async (email: string) => {
        const response: any = await api.post("/auth/resend-verification", { email });
        const payload = response.data || response;
        return payload.message || "Te enviamos un nuevo código a tu correo.";
      },

      logout: () => {
        const state = get();
        // Revoca la sesión en el API y borra la cookie httpOnly del refresh token.
        sessionRequest("logout", state.refreshToken ? { refreshToken: state.refreshToken } : {}).catch(() => {});
        if (typeof document !== "undefined") {
          document.cookie = "auth_session=; path=/; max-age=0";
        }
        set({
          user: null,
          tenant: null,
          tenants: [],
          tenantId: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        });
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      },

      refreshAuth: async () => {
        try {
          const legacy = get().refreshToken;
          const response: any = await sessionRequest("refresh", legacy ? { refreshToken: legacy } : {});
          const payload = response.data || response;
          set({ accessToken: payload.accessToken || get().accessToken, refreshToken: null });
        } catch {
          get().logout();
        }
      },

      fetchTenants: async () => {
        try {
          const response: any = await api.get("/users/tenants");
          const tenants = response.data || response;
          set({ tenants });
        } catch {
          // silent
        }
      },
    }),
    {
      name: "plataforma-auth",
      partialize: (state) => ({
        user: state.user,
        tenant: state.tenant,
        tenants: state.tenants,
        tenantId: state.tenantId,
        // Los tokens NO se guardan en localStorage (un XSS podría leerlos): el access token
        // vive en memoria y el refresh token en una cookie httpOnly del proxy de sesión.
        isAuthenticated: state.isAuthenticated,
      }),
      skipHydration: true,
    }
  )
);

if (typeof window !== "undefined" && useAuthStore.persist) {
  if (useAuthStore.persist.hasHydrated()) {
    useAuthStore.setState({ hasHydrated: true });
  }
  useAuthStore.persist.onFinishHydration(() => {
    useAuthStore.setState({ hasHydrated: true });
  });
  // skipHydration difiere la rehidratación del persist: sin esto, hasHydrated
  // jamás pasa a true en el navegador y pantallas como el login/dashboard se
  // quedan en "Cargando..." para siempre tras iniciar sesión en sesión fresca.
  void useAuthStore.persist.rehydrate();
}

export { useAuthStore };
