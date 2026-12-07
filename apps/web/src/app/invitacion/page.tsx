"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { INVITE_EMAIL_KEY, INVITE_TOKEN_KEY } from "@/lib/invite";

interface Preview {
  email: string;
  tenantName: string;
  role: string;
  status: string;
  expired: boolean;
}

function InvitationView() {
  const router = useRouter();
  const token = useSearchParams().get("token") || "";
  const { hasHydrated, ensureSession, user, logout, selectTenant, setUser } = useAuthStore();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) { setLoadError("Este enlace de invitación está incompleto."); return; }
    api.get(`/invitations/${encodeURIComponent(token)}/preview`)
      .then((res: any) => setPreview(res?.data ?? res))
      .catch((err: any) => setLoadError(err.response?.data?.message || "No pudimos abrir la invitación."));
  }, [token]);

  useEffect(() => {
    if (!hasHydrated) return;
    ensureSession().then(setSignedIn);
  }, [hasHydrated, ensureSession]);

  const usable = !!preview && preview.status === "pending" && !preview.expired;
  const sameAccount = !!user && !!preview && user.email.toLowerCase() === preview.email.toLowerCase();

  // Sin sesión: se guarda la invitación para volver aquí al terminar el registro o el login.
  const rememberInvite = () => {
    try {
      sessionStorage.setItem(INVITE_TOKEN_KEY, token);
      if (preview) sessionStorage.setItem(INVITE_EMAIL_KEY, preview.email);
    } catch {}
  };

  const join = async () => {
    setJoining(true);
    setError(null);
    try {
      const res: any = await api.post(`/invitations/${encodeURIComponent(token)}/accept`);
      const tenantId = (res?.data ?? res)?.tenantId;
      try { sessionStorage.removeItem(INVITE_TOKEN_KEY); sessionStorage.removeItem(INVITE_EMAIL_KEY); sessionStorage.removeItem("tenants:v1"); } catch {}
      const list: any = await api.get("/users/tenants");
      const tenants = list?.data ?? list ?? [];
      const joined = tenants.find((t: any) => t.id === tenantId);
      if (joined) {
        selectTenant({ id: joined.id, name: joined.name, slug: joined.slug, product: joined.product, isOwner: joined.isOwner });
        // Los permisos dependen del negocio activo: se vuelven a pedir para el nuevo.
        const me: any = await api.get("/auth/me");
        const u = me?.data ?? me;
        if (u?.id) setUser(u);
      }
      router.replace("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.message || "No pudimos aceptar la invitación. Inténtalo de nuevo.");
      setJoining(false);
    }
  };

  const switchAccount = () => {
    rememberInvite();
    logout();
    router.push("/login");
  };

  let body: React.ReactNode;
  if (loadError) {
    body = (
      <>
        <h1 className="text-2xl font-bold text-slate-900">Invitación no disponible</h1>
        <p className="mt-2 text-slate-500">{loadError}</p>
        <Link href="/login" className="mt-6 inline-block font-semibold text-slate-700 underline">Ir al inicio de sesión</Link>
      </>
    );
  } else if (!preview || signedIn === null) {
    body = <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-transparent" aria-label="Cargando" />;
  } else if (!usable) {
    body = (
      <>
        <h1 className="text-2xl font-bold text-slate-900">{preview.expired && preview.status === "pending" ? "Esta invitación venció" : "Esta invitación ya no está disponible"}</h1>
        <p className="mt-2 text-slate-500">
          {preview.status === "accepted"
            ? "Ya se usó para unirse al equipo. Inicia sesión para entrar."
            : `Pide a ${preview.tenantName} que te envíe una invitación nueva.`}
        </p>
        <Link href="/login" className="mt-6 inline-block font-semibold text-slate-700 underline">Ir al inicio de sesión</Link>
      </>
    );
  } else {
    body = (
      <>
        <p className="text-sm font-semibold uppercase tracking-wider text-amber-600">Invitación</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Únete a {preview.tenantName}</h1>
        <p className="mt-2 text-slate-500">
          Te invitaron como <strong className="text-slate-700">{preview.role}</strong>. La invitación es para <strong className="text-slate-700">{preview.email}</strong>.
        </p>
        {error && <p role="alert" className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {signedIn && sameAccount ? (
          <button type="button" onClick={join} disabled={joining} className="mt-6 w-full rounded-xl bg-secondary px-4 py-3 text-sm font-semibold text-[var(--color-on-secondary)] disabled:opacity-60">
            {joining ? "Uniéndote…" : `Unirme a ${preview.tenantName}`}
          </button>
        ) : signedIn ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p>Iniciaste sesión como <strong>{user?.email}</strong>, pero la invitación es para <strong>{preview.email}</strong>.</p>
            <button type="button" onClick={switchAccount} className="mt-3 font-semibold underline">Entrar con {preview.email}</button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <Link href="/register" onClick={rememberInvite} className="block w-full rounded-xl bg-secondary px-4 py-3 text-center text-sm font-semibold text-[var(--color-on-secondary)]">
              Crear mi cuenta
            </Link>
            <Link href="/login" onClick={rememberInvite} className="block w-full rounded-xl border-2 border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700">
              Ya tengo cuenta
            </Link>
          </div>
        )}
      </>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-6 py-12">
      <div className="w-full max-w-md text-center">
        <Image src="/images/brand/klibix-logo.png" alt="Klibix" width={652} height={200} className="mx-auto mb-10 h-11 w-auto object-contain" />
        {body}
      </div>
    </main>
  );
}

export default function InvitationPage() {
  return (
    <Suspense fallback={null}>
      <InvitationView />
    </Suspense>
  );
}
