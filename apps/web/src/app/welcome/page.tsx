"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { BrandMark } from "@/components/auth/auth-flow";
import api from "@/lib/api";

interface Plan {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  currency?: string;
  maxSites: number;
  maxUsers: number;
}

const GOALS = [
  { id: "business", label: "Sitio web para mi negocio" },
  { id: "store", label: "Vender productos online" },
  { id: "bookings", label: "Recibir reservas o citas" },
  { id: "portfolio", label: "Portafolio o marca personal" },
  { id: "landing", label: "Página para captar clientes" },
  { id: "migrate", label: "Trasladar un sitio existente" },
];

const FOOD_TYPES = [
  { id: "restaurant", label: "Restaurante" },
  { id: "burgers", label: "Hamburguesas" },
  { id: "pizza", label: "Pizzería" },
  { id: "cafe", label: "Cafetería o panadería" },
  { id: "fastfood", label: "Comida rápida" },
  { id: "foodtruck", label: "Food truck" },
  { id: "bar", label: "Bar o cócteles" },
  { id: "other", label: "Otro" },
];

const fmtDate = (d: Date) => d.toLocaleDateString("es", { day: "numeric", month: "short" });

export default function WelcomePage() {
  const router = useRouter();
  const { tenantId, hasHydrated, ensureSession, isAuthenticated } = useAuthStore();
  const [step, setStep] = useState<"payment" | "goals">("payment");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [planSlug, setPlanSlug] = useState<string>("");
  const [goals, setGoals] = useState<string[]>(["business"]);
  const [businessName, setBusinessName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [methods, setMethods] = useState<{ paypal: { enabled: boolean }; payphone: { enabled: boolean } } | null>(null);
  // Klibix Shop o Klibix Food: llega en la URL justo después de registrarse y se confirma con el servidor.
  const [product, setProduct] = useState<"shop" | "food" | null>(null);
  const [foodType, setFoodType] = useState("restaurant");
  const [whatsapp, setWhatsapp] = useState("");
  const [starter, setStarter] = useState(true);
  const isFood = product === "food";

  // Klibix Food empieza por su restaurante: el pago queda para después (tiene 3 días gratis
  // y el panel muestra cuándo termina la prueba).
  useEffect(() => {
    if (product === "food") setStep("goals");
    // Quien llega por Klibix Shop viene a vender: se preselecciona la tienda online.
    if (product === "shop") setGoals((g) => (g.length === 1 && g[0] === "business" ? ["store"] : g));
  }, [product]);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("product");
    if (fromUrl === "job") { router.replace("/dashboard/job?welcome=1"); return; }
    if (fromUrl === "food" || fromUrl === "shop") setProduct(fromUrl);
  }, [router]);

  useEffect(() => {
    if (!tenantId) return;
    api
      .get(`/tenants/${tenantId}/settings`)
      .then((res: any) => {
        const p = (res.data || res)?.product;
        if (p === "job") { router.replace("/dashboard/job"); return; }
        if (p === "food" || p === "shop") setProduct(p);
      })
      .catch(() => setProduct((cur) => cur || "shop"));
  }, [tenantId, router]);

  useEffect(() => {
    if (!hasHydrated) return;
    (async () => {
      if (!(await ensureSession())) router.replace("/login");
    })();
  }, [hasHydrated, ensureSession, router, isAuthenticated]);

  useEffect(() => {
    if (!product) return;
    api
      .get(`/plans?product=${product}`)
      .then((res: any) => {
        const list: Plan[] = (res.data || res || []).filter((p: Plan) => Number(p.price) > 0);
        setPlans(list);
        if (list[0]) setPlanSlug(list[0].slug);
      })
      .catch(() => setPlans([]));
  }, [product]);

  useEffect(() => {
    api
      .get("/billing/payment-methods")
      .then((res: any) => setMethods(res.data || res))
      .catch(() => setMethods(null));
  }, []);

  const plan = useMemo(() => plans.find((p) => p.slug === planSlug), [plans, planSlug]);
  const trialEnd = useMemo(() => new Date(Date.now() + 3 * 86400000), []);

  const startPayment = async () => {
    if (!planSlug) return;
    setBusy(true);
    setError(null);
    try {
      const res: any = await api.post("/billing/payment-link", { planSlug });
      const data = res.data || res;
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }
      setError("No pudimos abrir la pasarela de pago.");
    } catch (err: any) {
      setError(err.response?.data?.message || "No pudimos abrir la pasarela de pago. Puedes omitir este paso.");
    } finally {
      setBusy(false);
    }
  };

  const startPaypal = async () => {
    if (!planSlug) return;
    setBusy(true);
    setError(null);
    try {
      const res: any = await api.post("/billing/paypal/create-order", { planSlug });
      const data = res.data || res;
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
        return;
      }
      setError("No pudimos abrir PayPal.");
    } catch (err: any) {
      setError(err.response?.data?.message || "No pudimos abrir PayPal. Puedes omitir este paso.");
    } finally {
      setBusy(false);
    }
  };

  const finish = async (skipGoals = false) => {
    setBusy(true);
    const name = businessName.trim();
    const chosen = skipGoals ? [] : goals;
    try {
      if (tenantId) {
        // El nombre del negocio también será el nombre del primer sitio.
        if (name) {
          await api.put(`/tenants/${tenantId}`, { name });
          useAuthStore.setState((s: any) => ({ tenant: s.tenant ? { ...s.tenant, name } : s.tenant }));
          // El enlace del menú toma el nombre del restaurante (si está libre).
          if (isFood) await api.put("/food/settings", { slug: name, slugAuto: true }).catch(() => undefined);
        }
        if (isFood && !skipGoals) {
          const wa = whatsapp.replace(/\D/g, "");
          if (wa) await api.put("/food/settings", { settings: { whatsapp: wa } }).catch(() => undefined);
          if (starter) await api.post("/food/menu/starter", { type: foodType }).catch(() => undefined);
        }
        await api.put(`/tenants/${tenantId}/settings`, {
          onboarding: { completed: true, goals: isFood ? (skipGoals ? [] : [foodType]) : chosen },
        });
      }
    } catch {
      // No bloquea: el panel sigue funcionando aunque no se guarden las preferencias.
    }
    if (isFood) {
      // Klibix Food no usa plantillas: va directo a su panel para armar el menú.
      router.replace("/dashboard/food?welcome=1");
      return;
    }
    // Directo a elegir plantilla (ya ordenada según lo que quiere crear).
    router.replace(chosen.length ? `/dashboard/sites/new?goals=${chosen.join(",")}` : "/dashboard/sites/new");
  };

  const toggleGoal = (id: string) =>
    setGoals((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));

  return (
    <div className="sp-dark-screen flex flex-col">
      <header className="flex items-center justify-between px-8 py-6">
        <BrandMark />
        <button
          onClick={() => (step === "payment" ? setStep("goals") : finish(true))}
          className="sp-btn-light"
        >
          Omitir
        </button>
      </header>

      {step === "payment" ? (
        <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6">
          <div className="grid w-full max-w-[820px] overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.03] md:grid-cols-2">
            <div className="flex flex-col p-10">
              <h1 className="text-[30px] font-medium leading-tight tracking-tight">
                Empieza gratis,
                <br />
                sigue desde {plan ? `${Number(plan.price)} $` : "poco"}
              </h1>
              <dl className="mt-10 divide-y divide-white/10 text-[15px]">
                <div className="flex justify-between py-4">
                  <dt className="text-white/70">Hoy</dt>
                  <dd>3 días gratis</dd>
                </div>
                <div className="flex justify-between py-4">
                  <dt className="text-white/70">{fmtDate(trialEnd)}</dt>
                  <dd>{plan ? `${Number(plan.price)} $/mes · plan ${plan.name}` : "Elige un plan"}</dd>
                </div>
                <div className="flex justify-between py-4">
                  <dt className="text-white/70">Siempre</dt>
                  <dd>Cancela en cualquier momento</dd>
                </div>
              </dl>
            </div>

            <div className="m-2 rounded-[22px] bg-white p-6 text-[#303030]">
              <p className="mb-3 text-sm font-semibold">Elige tu plan</p>
              <div className="space-y-2">
                {plans.length === 0 && (
                  <p className="rounded-xl bg-[#f1f2f3] p-4 text-sm text-[#616161]">
                    Los planes de pago no están disponibles por ahora. Puedes omitir este paso y empezar tu prueba.
                  </p>
                )}
                {plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlanSlug(p.slug)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                      planSlug === p.slug ? "border-[var(--color-secondary)] ring-1 ring-[var(--color-secondary)]" : "border-[#c9cccf] hover:border-[#8a8a8a]"
                    }`}
                  >
                    <span>
                      <span className="block font-semibold">{p.name}</span>
                      <span className="text-xs text-[#616161]">
                        {isFood ? "" : `${p.maxSites} ${p.maxSites === 1 ? "sitio" : "sitios"} · `}
                        {p.maxUsers} {p.maxUsers === 1 ? "usuario" : "usuarios"}
                      </span>
                    </span>
                    <span className="font-semibold">{Number(p.price)} $/mes</span>
                  </button>
                ))}
              </div>

              {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

              {methods?.paypal?.enabled && (
                <button onClick={startPaypal} disabled={busy || !plan} className="sp-btn mt-5">
                  {busy ? "Abriendo PayPal..." : "Pagar con PayPal"}
                </button>
              )}
              {(methods === null || methods.payphone?.enabled) && (
                <button
                  onClick={startPayment}
                  disabled={busy || !plan}
                  className={methods?.paypal?.enabled ? "sp-btn-light mt-3 w-full" : "sp-btn mt-5"}
                >
                  {busy ? "Abriendo pasarela..." : methods?.payphone?.enabled ? "Pagar con tarjeta" : "Agregar método de pago"}
                </button>
              )}
              {methods && !methods.paypal?.enabled && !methods.payphone?.enabled && (
                <button disabled className="sp-btn mt-5 opacity-60">Pago no disponible</button>
              )}
              <button onClick={() => setStep("goals")} className="sp-link mt-3 block w-full text-center">
                Omitir por ahora
              </button>
              <p className="mt-4 text-center text-xs leading-relaxed text-[#8a8a8a]">
                No se te cobra durante la prueba. Si no agregas un método de pago, tu {isFood ? "menú" : "sitio"} seguirá
                disponible hasta que termine la prueba.
              </p>
            </div>
          </div>
        </main>
      ) : (
        <main className="flex flex-1 flex-col items-center px-4 pb-16 pt-8">
          <h1 className="text-center text-[30px] font-medium tracking-tight">
            {isFood ? "Cuéntanos de tu restaurante" : "Cuéntanos de tu negocio"}
          </h1>
          <p className="mt-2 text-center text-lg text-white/60">
            {isFood
              ? "Con esto preparamos tu menú digital. Lo puedes cambiar cuando quieras."
              : "Con esto te mostramos las plantillas que mejor te sirven."}
          </p>
          <div className="sp-card mt-10 w-full max-w-[520px] !p-6">
            <label htmlFor="business-name" className="mb-1.5 block text-sm font-medium text-[#303030]">Nombre de tu negocio</label>
            <input
              id="business-name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              maxLength={60}
              placeholder={isFood ? "Ej. Brasa & Barrio" : "Ej. Panadería La Esquina"}
              className="sp-input mb-5"
              autoFocus
            />
            <p className="mb-2 text-sm font-medium text-[#303030]">{isFood ? "¿Qué tipo de negocio tienes?" : "¿Qué quieres crear?"}</p>
            {isFood ? (
              <div className="flex flex-wrap gap-2">
                {FOOD_TYPES.map((t) => (
                  <button key={t.id} type="button" className="sp-chip" data-on={foodType === t.id} onClick={() => setFoodType(t.id)}>
                    <span aria-hidden>{foodType === t.id ? "✓" : "+"}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            ) : null}
            {isFood && (
              <>
                <label htmlFor="wa" className="mb-1.5 mt-5 block text-sm font-medium text-[#303030]">WhatsApp para recibir pedidos</label>
                <input
                  id="wa"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  inputMode="tel"
                  placeholder="Ej. 593991234567 (con código de país)"
                  className="sp-input"
                />
                <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-[#303030]">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#303030]" checked={starter} onChange={(e) => setStarter(e.target.checked)} />
                  <span>
                    <span className="font-medium">Crear un menú de ejemplo para empezar</span>
                    <span className="block text-xs text-[#616161]">Con categorías y platos típicos de tu negocio. Solo cambias nombres y precios.</span>
                  </span>
                </label>
              </>
            )}
            {!isFood && (
            <div className="flex flex-wrap gap-2">
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="sp-chip"
                  data-on={goals.includes(g.id)}
                  onClick={() => toggleGoal(g.id)}
                >
                  <span aria-hidden>{goals.includes(g.id) ? "✓" : "+"}</span>
                  {g.label}
                </button>
              ))}
            </div>
            )}
            <button onClick={() => finish(false)} disabled={busy} className="sp-btn mt-6 !h-12 !rounded-2xl">
              {busy ? "Preparando tu panel..." : "Continuar"}
            </button>
          </div>
        </main>
      )}
    </div>
  );
}
