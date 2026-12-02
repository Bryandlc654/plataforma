"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

interface PaypalConfig {
  enabled: boolean;
  mode: "sandbox" | "live";
  clientId: string;
  hasSecret: boolean;
}

interface PayphoneConfig {
  enabled: boolean;
  storeId: string;
  hasToken: boolean;
  source: "db" | "env" | "none";
}

const inputCls = "w-full rounded-xl border border-[#e3e3e3] px-3 py-2.5 font-mono text-sm text-[#303030] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[rgba(var(--color-primary-rgb),0.15)]";

export default function PlatformPaymentsPage() {
  const { user } = useAuthStore();
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<"sandbox" | "live">("sandbox");
  const [clientId, setClientId] = useState("");
  const [secret, setSecret] = useState("");
  const [hasSecret, setHasSecret] = useState(false);
  const [ppEnabled, setPpEnabled] = useState(false);
  const [ppStoreId, setPpStoreId] = useState("");
  const [ppToken, setPpToken] = useState("");
  const [ppHasToken, setPpHasToken] = useState(false);
  const [ppSource, setPpSource] = useState<"db" | "env" | "none">("none");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canEdit = user?.roles?.includes("super_admin") || user?.roles?.includes("platform_admin");

  const load = async () => {
    setLoading(true);
    try {
      const res: any = await api.get("/platform/payments");
      const data = res.data || res;
      const config: PaypalConfig = data?.paypal || {};
      setEnabled(config.enabled === true);
      setMode(config.mode === "live" ? "live" : "sandbox");
      setClientId(config.clientId || "");
      setHasSecret(config.hasSecret === true);
      const ph: PayphoneConfig = data?.payphone || {};
      setPpEnabled(ph.enabled === true);
      setPpStoreId(ph.storeId || "");
      setPpHasToken(ph.hasToken === true);
      setPpSource(ph.source || "none");
    } catch (err: any) {
      setError(err.response?.data?.message || "No se pudo cargar la configuración de pagos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canEdit) load();
    else setLoading(false);
  }, [canEdit]);

  const save = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await api.put("/platform/payments", {
        paypal: { enabled, mode, clientId, secret },
        payphone: { enabled: ppEnabled, storeId: ppStoreId, token: ppToken },
      });
      setSecret("");
      setPpToken("");
      setMessage("Configuración guardada. Los pagos de planes se enviarán a estas cuentas.");
      await load();
    } catch (err: any) {
      setError(err.response?.data?.message || "No se pudo guardar la configuración.");
    } finally {
      setSaving(false);
    }
  };

  if (!canEdit) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <h1 className="text-lg font-semibold text-amber-900">Sin permisos</h1>
          <p className="mt-1 text-sm text-amber-800">
            Solo el superadmin o el admin de plataforma pueden configurar los pagos de la plataforma.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="p-8 text-sm text-[#616161]">Cargando configuración de pagos...</div>;
  }

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-8">
      <div className="mb-8">
        <h1 className="text-xl font-bold text-[#303030]">Pagos de la plataforma</h1>
        <p className="mt-1 text-sm text-[#616161]">
          Configura las cuentas que recibirán los pagos de los planes, suscripciones y dominios. Las credenciales se guardan cifradas.
        </p>
      </div>

      {message && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-xl shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)] bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold text-[#303030]">PayPal</h2>
              <p className="mt-1 text-sm text-[#616161]">
                Usa las credenciales de una app REST de PayPal. El dinero entra directamente a esa cuenta.
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#303030]">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-[#d4d4d4] text-[var(--color-primary)] focus:ring-[rgba(var(--color-primary-rgb),0.2)]"
              />
              Activo
            </label>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-[#303030]">Modo</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value === "live" ? "live" : "sandbox")}
                className="w-full rounded-xl shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)] bg-white px-3 py-2.5 text-sm text-[#303030] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[rgba(var(--color-primary-rgb),0.15)]"
              >
                <option value="sandbox">Pruebas (sandbox)</option>
                <option value="live">Producción (live)</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#303030]">Client ID</label>
              <input
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="AeA1Q..."
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium text-[#303030]">Secret</label>
              <input
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder={hasSecret ? "•••••••• (ya guardado)" : "EGn1..."}
                className="w-full rounded-xl border border-[#e3e3e3] px-3 py-2.5 font-mono text-sm text-[#303030] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[rgba(var(--color-primary-rgb),0.15)]"
              />
              <p className="mt-2 text-xs text-[#616161]">
                Déjalo vacío para conservar el secret actual.
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-[#ebebeb] pt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold text-[#303030]">Payphone (tarjeta)</h2>
                <p className="mt-1 text-sm text-[#616161]">
                  Botón de Pagos de Payphone: el cliente paga con tarjeta en la página de Payphone y vuelve a Facturación, donde el pago se confirma.
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#303030]">
                <input
                  type="checkbox"
                  checked={ppEnabled}
                  onChange={(e) => setPpEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-[#d4d4d4] text-[var(--color-primary)] focus:ring-[rgba(var(--color-primary-rgb),0.2)]"
                />
                Activo
              </label>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-medium text-[#303030]">Token</label>
                <input
                  type="password"
                  value={ppToken}
                  onChange={(e) => setPpToken(e.target.value)}
                  placeholder={ppSource === "db" ? "•••••••• (ya guardado)" : ppSource === "env" ? "Se usa PAYPHONE_TOKEN del servidor" : "Token de la aplicación de Payphone"}
                  className={inputCls}
                />
                <p className="mt-2 text-xs text-[#616161]">
                  {ppSource === "env"
                    ? "Hoy se usa el token de la variable PAYPHONE_TOKEN. Si guardas uno aquí, tendrá prioridad."
                    : "Déjalo vacío para conservar el token actual."}
                </p>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-[#303030]">Store ID (opcional)</label>
                <input value={ppStoreId} onChange={(e) => setPpStoreId(e.target.value)} placeholder="Store ID" className={inputCls} />
              </div>
            </div>
            {!ppHasToken && ppEnabled && <p className="mt-3 text-xs text-amber-700">Agrega el token para poder activar Payphone.</p>}
          </div>

          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="mt-6 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-on-primary)] transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Guardar configuración"}
          </button>
        </section>

        <section className="h-fit rounded-xl shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)] bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-[#303030]">Cómo funciona</h2>
          <ol className="mt-4 space-y-3 text-sm text-[#616161]">
            <li className="flex gap-2"><span className="font-semibold text-[var(--color-primary)]">1.</span> Crea una app REST en el panel de desarrolladores de PayPal.</li>
            <li className="flex gap-2"><span className="font-semibold text-[var(--color-primary)]">2.</span> Copia el Client ID y el Secret de esa app.</li>
            <li className="flex gap-2"><span className="font-semibold text-[var(--color-primary)]">3.</span> Actívalos aquí y guarda. Los cobros de planes llegarán a esa cuenta.</li>
          </ol>

          <div className="mt-5 rounded-xl bg-[#f7f7f7] p-4 text-xs leading-relaxed text-[#616161]">
            Usa el modo <strong>sandbox</strong> para probar con cuentas de prueba y cámbialo a <strong>live</strong> cuando estés listo para cobrar de verdad.
          </div>

          <div className="mt-5 flex items-center justify-between rounded-xl border border-[#e3e3e3] px-4 py-3">
            <div>
              <p className="text-sm font-medium text-[#303030]">Estado</p>
              <p className="text-xs text-[#616161]">{enabled ? "PayPal activo para planes" : "PayPal inactivo"}</p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${enabled ? "bg-emerald-50 text-emerald-700" : "bg-[#f1f1f1] text-[#616161]"}`}>
              {enabled ? "Activo" : "Inactivo"}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-[#e3e3e3] px-4 py-3">
            <div>
              <p className="text-sm font-medium text-[#303030]">Payphone</p>
              <p className="text-xs text-[#616161]">{ppEnabled && ppHasToken ? "Tarjeta activa para planes" : "Tarjeta inactiva"}</p>
            </div>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ppEnabled && ppHasToken ? "bg-emerald-50 text-emerald-700" : "bg-[#f1f1f1] text-[#616161]"}`}>
              {ppEnabled && ppHasToken ? "Activo" : "Inactivo"}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
