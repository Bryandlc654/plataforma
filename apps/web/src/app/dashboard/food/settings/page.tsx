"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import api from "@/lib/api";
import MediaPicker from "@/components/media-picker";
import { useAuthStore } from "@/stores/auth-store";
import { DAY_LABELS, FoodSettings, MENU_TEMPLATES, MenuTemplate, PAYMENT_LABELS, PaymentMethod, menuUrl, unwrap, whatsappNumber } from "@/lib/food";

const card = "rounded-xl bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";

const TIMEZONES = [
  "America/Guayaquil", "America/Bogota", "America/Lima", "America/Mexico_City", "America/Santiago",
  "America/Argentina/Buenos_Aires", "America/Caracas", "America/Santo_Domingo", "America/Panama",
  "America/Costa_Rica", "America/Montevideo", "America/La_Paz", "America/Asuncion", "America/New_York", "Europe/Madrid",
];

interface Data {
  name: string;
  slug: string;
  logoUrl: string | null;
  settings: FoodSettings;
  status: { isOpen: boolean; label: string };
  onlinePayments?: { payphone: boolean };
}

/**
 * Credenciales de Payphone del restaurante (el dinero va a SU cuenta de Payphone).
 * Usa la misma configuración de pagos del negocio que la tienda (/payments/config).
 */
function PayphoneSettings({ slug, onReadyChange }: { slug: string; onReadyChange: (ready: boolean) => void }) {
  const [cfg, setCfg] = useState<any>(null);
  const [form, setForm] = useState({ enabled: false, mode: "sandbox", token: "", storeId: "" });
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const load = async () => {
    try {
      const c = unwrap<any>(await api.get("/payments/config"));
      setCfg(c);
      const ph = c?.providers?.payphone || {};
      setForm({ enabled: !!ph.enabled, mode: ph.mode || "sandbox", token: ph.token || "", storeId: ph.storeId || "" });
      onReadyChange(!!ph.enabled && !!ph.hasToken && !!ph.storeId);
    } catch {
      setCfg(false);
    }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (cfg === null) return <div className="h-24 animate-pulse rounded-lg bg-[#f1f1f1]" />;
  if (cfg === false) return null;
  const canEdit = cfg.canEdit !== false;
  const responseUrl = menuUrl(slug);

  const save = async () => {
    setSaving(true);
    setNote(null);
    try {
      const pp = cfg?.providers?.paypal || {};
      await api.put("/payments/config", {
        defaultMethod: cfg?.defaultMethod || "cod",
        providers: {
          paypal: { enabled: !!pp.enabled, mode: pp.mode || "sandbox", clientId: pp.clientId || "" },
          payphone: { enabled: form.enabled, mode: form.mode, token: form.token.trim(), storeId: form.storeId.trim() },
        },
      });
      await load();
      setNote({ ok: true, text: "Payphone guardado." });
    } catch (err: any) {
      setNote({ ok: false, text: err.response?.data?.message || "No se pudo guardar Payphone." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-[#e3e3e3] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-[#303030]">Cobro con tarjeta en línea (Payphone)</p>
          <p className="mt-0.5 text-[12px] text-[#616161]">El cliente paga al hacer el pedido y el dinero entra a tu cuenta de Payphone. El pedido llega a cocina cuando el pago se confirma.</p>
        </div>
        <label className="flex items-center gap-2 whitespace-nowrap text-[13px] text-[#303030]">
          <input type="checkbox" className="h-4 w-4 accent-[#303030]" disabled={!canEdit} checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
          Activar
        </label>
      </div>
      {form.enabled && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Modo</label>
            <select className="input-field" disabled={!canEdit} value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}>
              <option value="sandbox">Pruebas</option>
              <option value="live">Producción</option>
            </select>
          </div>
          <div>
            <label className="label">Store ID</label>
            <input className="input-field" disabled={!canEdit} value={form.storeId} onChange={(e) => setForm({ ...form, storeId: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Token (aplicación WEB)</label>
            <input className="input-field font-mono" disabled={!canEdit} value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} placeholder={!canEdit ? "•••••••• (solo el dueño lo ve)" : "Token de la aplicación WEB de Payphone"} />
          </div>
          <div className="sm:col-span-2 rounded-lg bg-[#f7f7f7] p-3 text-[12px] text-[#616161]">
            En Payphone Developer, en tu aplicación <strong>WEB</strong>, configura el dominio y esta <strong>URL de respuesta</strong>:
            <code className="mt-1 block break-all rounded bg-white px-2 py-1 text-[#303030]">{responseUrl}</code>
            El token queda visible en el navegador de tus clientes (así funciona la Cajita de Payphone): usa siempre el de una aplicación WEB restringida a tu dominio.
          </div>
        </div>
      )}
      {note && <p className={`text-[12px] ${note.ok ? "text-[#0c5132]" : "text-[#8e0b21]"}`}>{note.text}</p>}
      {canEdit ? (
        <button type="button" onClick={save} disabled={saving} className="btn-secondary text-[13px] disabled:opacity-60">{saving ? "Guardando..." : "Guardar Payphone"}</button>
      ) : (
        <p className="text-[12px] text-[#8a8a8a]">Solo el dueño del negocio puede cambiar las credenciales de pago.</p>
      )}
    </div>
  );
}

/** Boceto de cada plantilla para elegir de un vistazo. */
function TemplateSketch({ id, accent, dark }: { id: MenuTemplate; accent: string; dark: boolean }) {
  const bg = dark ? "#151515" : id === "bistro" ? "#f6f0e6" : id === "cafe" ? "#fff8f1" : "#ffffff";
  const card = dark ? "#262626" : id === "gallery" ? "#efefee" : id === "bistro" ? "transparent" : "#ffffff";
  const ink = dark ? "#e7e5e4" : "#292524";
  const line = dark ? "#333" : "#e7e0d5";
  const bar = (w: string, h = 4, c = ink, o = 0.85) => <span className="block rounded-full" style={{ width: w, height: h, background: c, opacity: o }} />;
  return (
    <div className="h-[150px] overflow-hidden rounded-lg border border-black/10" style={{ background: bg }}>
      {id === "street" && (
        <>
          <div className="h-10" style={{ background: `linear-gradient(135deg, ${accent}, #222)` }} />
          <div className="space-y-1.5 px-2.5 pt-2">
            {bar("55%", 7)}
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => <span key={i} className="h-3 w-8 rounded-full" style={{ background: i === 0 ? accent : line }} />)}
            </div>
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-1.5 rounded-md p-1.5" style={{ background: card, border: `1px solid ${line}` }}>
                <div className="flex-1 space-y-1">{bar("70%")}{bar("40%", 3, accent, 1)}</div>
                <span className="h-7 w-7 rounded" style={{ background: line }} />
              </div>
            ))}
          </div>
        </>
      )}
      {id === "gallery" && (
        <>
          <div className="relative h-14" style={{ background: `linear-gradient(160deg, #444, ${accent})` }}>
            <span className="absolute bottom-1.5 left-2">{bar("60px", 6, "#fff", 1)}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 p-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-1">
                <span className="block aspect-square rounded" style={{ background: i % 2 ? card : `${accent}33` }} />
                {bar("80%", 3)}
              </div>
            ))}
          </div>
        </>
      )}
      {id === "bistro" && (
        <div className="flex flex-col items-center px-3 pt-3">
          <span className="h-5 w-5 rounded-full border" style={{ borderColor: line }} />
          <span className="mt-1.5 font-serif text-[13px] font-bold" style={{ color: ink }}>Carta</span>
          <span className="mt-1 flex w-16 items-center gap-1">
            <span className="h-px flex-1" style={{ background: line }} />
            <span className="text-[8px]" style={{ color: accent }}>✦</span>
            <span className="h-px flex-1" style={{ background: line }} />
          </span>
          <div className="mt-2 w-full space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i}>
                <div className="flex items-end gap-1">
                  {bar("38%", 4)}
                  <span className="mb-0.5 flex-1 border-b border-dotted" style={{ borderColor: ink, opacity: 0.4 }} />
                  {bar("14%", 4)}
                </div>
                <span className="mt-0.5 block">{bar("60%", 2, ink, 0.35)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {id === "cafe" && (
        <div className="px-2.5 pt-2">
          <div className="h-9 rounded-xl" style={{ background: `linear-gradient(135deg, ${accent}aa, ${accent}44)` }} />
          <div className="-mt-3 flex justify-center">
            <span className="h-6 w-6 rounded-full border-2" style={{ background: accent, borderColor: bg }} />
          </div>
          <div className="mx-auto mt-1 w-1/2">{bar("100%", 5)}</div>
          <div className="mt-2 rounded-xl p-1" style={{ background: card }}>
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-1.5 p-1">
                <span className="h-6 w-6 rounded-lg" style={{ background: `${accent}44` }} />
                <div className="flex-1">{bar("70%", 3)}</div>
                <span className="h-3 w-7 rounded-full" style={{ background: `${accent}33` }} />
              </div>
            ))}
          </div>
        </div>
      )}
      {id === "smash" && (
        <div className="relative h-full" style={{ background: dark ? "#0d0d0d" : "#fdf6d0" }}>
          <div className="relative h-[58px]" style={{ background: `linear-gradient(160deg, #3a2a1c, #0d0d0d)` }}>
            <span className="absolute bottom-2 left-2 block h-2 w-14 rounded-sm" style={{ background: "#fdf6d0" }} />
            <span className="absolute bottom-2 left-[66px] block h-2 w-6 rounded-sm" style={{ background: accent }} />
          </div>
          <div className="-mt-1 -rotate-2 py-[3px]" style={{ background: accent }}>
            <span className="mx-2 block h-1 rounded-full bg-black/70" />
          </div>
          <div className="mt-1.5 flex gap-1 px-2">
            {["#e3342f", accent, "#f5c542"].map((c) => <span key={c} className="h-5 w-8 rounded" style={{ background: c }} />)}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1 px-2">
            {[0, 1].map((i) => (
              <div key={i} className="rounded" style={{ background: dark ? "#1c1c1c" : "#fffbe6", border: `1px solid ${dark ? "#2a2a2a" : "#e6d99c"}` }}>
                <span className="block h-5 rounded-t" style={{ background: "#3a2a1c" }} />
                <div className="flex items-center justify-between p-1">
                  <span className="block h-1.5 w-6 rounded-sm" style={{ background: accent }} />
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />
                </div>
              </div>
            ))}
          </div>
          <span className="absolute bottom-1 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full" style={{ background: accent }} />
        </div>
      )}
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-[#e3e3e3] py-6 last:border-0 md:grid-cols-[260px_1fr]">
      <div>
        <h2 className="text-[14px] font-semibold text-[#303030]">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-[#616161]">{description}</p>}
      </div>
      <div className={`${card} space-y-4`}>{children}</div>
    </section>
  );
}

function Check({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#303030]" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-[13px] font-medium text-[#303030]">{label}</span>
        {hint && <span className="block text-[12px] text-[#8a8a8a]">{hint}</span>}
      </span>
    </label>
  );
}

export default function FoodSettingsPage() {
  const { tenantId } = useAuthStore();
  const [data, setData] = useState<Data | null>(null);
  const [initial, setInitial] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [payphoneReady, setPayphoneReady] = useState(false);
  const [picker, setPicker] = useState<"logo" | "cover" | null>(null);
  const [qr, setQr] = useState("");
  const [table, setTable] = useState("");
  const [tableQr, setTableQr] = useState("");

  useEffect(() => {
    if (!tenantId) return;
    api
      .get("/food/settings")
      .then((r) => {
        const d = unwrap<Data>(r);
        setData(d);
        setInitial(JSON.stringify(d));
      })
      .catch((err) => setMsg({ type: "error", text: err.response?.data?.message || "No pudimos cargar la configuración." }));
  }, [tenantId]);

  useEffect(() => {
    if (!data?.slug) return;
    QRCode.toDataURL(menuUrl(data.slug), { width: 512, margin: 2 }).then(setQr).catch(() => setQr(""));
  }, [data?.slug]);

  useEffect(() => {
    const t = table.trim();
    if (!data?.slug || !t) {
      setTableQr("");
      return;
    }
    QRCode.toDataURL(`${menuUrl(data.slug)}?mesa=${encodeURIComponent(t)}`, { width: 512, margin: 2 }).then(setTableQr).catch(() => setTableQr(""));
  }, [data?.slug, table]);

  if (!data) {
    return (
      <main className="mx-auto w-full max-w-[1000px] p-4 sm:p-6">
        {msg ? <p className="rounded-lg bg-[#fedad9] px-3 py-2 text-[13px] text-[#8e0b21]">{msg.text}</p> : <div className="h-96 animate-pulse rounded-xl bg-[#e3e3e3]" />}
      </main>
    );
  }

  const s = data.settings;
  const dirty = JSON.stringify(data) !== initial;
  const set = (patch: Partial<FoodSettings>) => setData({ ...data, settings: { ...s, ...patch } });
  const setDay = (i: number, patch: Partial<FoodSettings["hours"][number]>) =>
    set({ hours: s.hours.map((h, k) => (k === i ? { ...h, ...patch } : h)) });
  const togglePayment = (m: PaymentMethod) =>
    set({ paymentMethods: s.paymentMethods.includes(m) ? s.paymentMethods.filter((x) => x !== m) : [...s.paymentMethods, m] });

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const d = unwrap<Data>(await api.put("/food/settings", { name: data.name, slug: data.slug, logoUrl: data.logoUrl || "", settings: data.settings }));
      setData(d);
      setInitial(JSON.stringify(d));
      useAuthStore.setState((st: any) => ({ tenant: st.tenant ? { ...st.tenant, name: d.name, slug: d.slug } : st.tenant }));
      setMsg({ type: "ok", text: "Cambios guardados" });
      setTimeout(() => setMsg(null), 2500);
    } catch (err: any) {
      setMsg({ type: "error", text: err.response?.data?.message || "No se pudieron guardar los cambios." });
    } finally {
      setSaving(false);
    }
  };

  // Al elegir plantilla se aplica su fondo sugerido, y su color solo si el dueño no puso uno propio.
  const pickTemplate = (id: MenuTemplate) => {
    const tpl = MENU_TEMPLATES.find((t) => t.id === id)!;
    const untouchedAccent = MENU_TEMPLATES.some((t) => t.accent.toLowerCase() === s.accentColor.toLowerCase());
    set({ template: id, theme: tpl.theme, ...(untouchedAccent ? { accentColor: tpl.accent } : {}) });
  };
  const previewUrl = (id: MenuTemplate) => {
    const tpl = MENU_TEMPLATES.find((t) => t.id === id)!;
    return `${menuUrl(data.slug)}?template=${id}&theme=${id === s.template ? s.theme : tpl.theme}`;
  };

  const noFulfillment = !s.delivery.enabled && !s.pickup.enabled && !s.dineIn.enabled;

  return (
    <main className="mx-auto w-full max-w-[1000px] p-4 pb-28 sm:p-6 sm:pb-28">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Mi restaurante</h1>
          <p className="page-subtitle">Lo que ven tus clientes en el menú y cómo recibes los pedidos.</p>
        </div>
        <a href={menuUrl(data.slug)} target="_blank" rel="noreferrer" className="btn-secondary">Ver mi menú ↗</a>
      </div>

      <Section title="Recepción de pedidos" description="Pausa los pedidos cuando tengas mucha demanda o cierres antes.">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-[#303030]">{s.acceptingOrders ? "Recibiendo pedidos" : "Pedidos pausados"}</p>
            <p className="text-[12px] text-[#8a8a8a]">Según tu horario ahora: {data.status.label}</p>
          </div>
          <button onClick={() => set({ acceptingOrders: !s.acceptingOrders })} className={s.acceptingOrders ? "btn-secondary" : "btn-primary"}>
            {s.acceptingOrders ? "Pausar pedidos" : "Reanudar pedidos"}
          </button>
        </div>
        <Check
          on={s.ordersWhenClosed}
          onChange={(v) => set({ ordersWhenClosed: v })}
          label="Aceptar pedidos fuera de horario"
          hint="Útil para pedidos programados. Si está apagado, fuera de horario el menú se ve pero no se puede pedir."
        />
      </Section>

      <Section title="Datos del restaurante" description="Nombre, logo y portada que aparecen arriba del menú.">
        <div>
          <label className="label">Nombre</label>
          <input className="input-field" value={data.name} maxLength={80} onChange={(e) => setData({ ...data, name: e.target.value })} />
        </div>
        <div>
          <label className="label">Frase corta</label>
          <input className="input-field" value={s.tagline} maxLength={120} onChange={(e) => set({ tagline: e.target.value })} placeholder="Ej. Smash burgers y cócteles de la casa" />
        </div>
        <div>
          <label className="label">Descripción</label>
          <textarea className="input-field" rows={3} value={s.description} maxLength={600} onChange={(e) => set({ description: e.target.value })} placeholder="Cuéntale a tus clientes qué te hace especial." />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Logo</label>
            <div className="flex items-center gap-3">
              <button onClick={() => setPicker("logo")} className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#8a8a8a]/60 bg-[#f7f7f7] text-[12px] text-[#616161]">
                {data.logoUrl ? <img src={data.logoUrl} alt="" className="h-full w-full object-contain" /> : "+ Logo"}
              </button>
              {data.logoUrl && <button className="text-[12px] text-[#c70a24] hover:underline" onClick={() => setData({ ...data, logoUrl: null })}>Quitar</button>}
            </div>
          </div>
          <div>
            <label className="label">Foto de portada</label>
            <div className="flex items-center gap-3">
              <button onClick={() => setPicker("cover")} className="flex h-16 w-28 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#8a8a8a]/60 bg-[#f7f7f7] text-[12px] text-[#616161]">
                {s.coverUrl ? <img src={s.coverUrl} alt="" className="h-full w-full object-cover" /> : "+ Portada"}
              </button>
              {s.coverUrl && <button className="text-[12px] text-[#c70a24] hover:underline" onClick={() => set({ coverUrl: "" })}>Quitar</button>}
            </div>
          </div>
        </div>
      </Section>

      <Section title="Enlace y código QR" description="Comparte el enlace en redes o imprime el QR para tus mesas y empaques.">
        <div>
          <label className="label">Enlace del menú</label>
          <div className="flex items-center overflow-hidden rounded-lg border border-[#8a8a8a]/60 focus-within:ring-2">
            <span className="whitespace-nowrap bg-[#f7f7f7] px-3 py-1.5 text-[13px] text-[#616161]">{menuUrl("").replace(/^https?:\/\//, "")}</span>
            <input
              className="w-full px-2 py-1.5 text-[13px] text-[#303030] outline-none"
              value={data.slug}
              maxLength={60}
              onChange={(e) => setData({ ...data, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
            />
          </div>
          <p className="mt-1 text-[12px] text-[#8a8a8a]">Si lo cambias, el enlace y el QR anteriores dejarán de funcionar.</p>
        </div>
        {qr && (
          <div className="flex items-center gap-4">
            <img src={qr} alt="Código QR del menú" className="h-32 w-32 rounded-lg border border-[#e3e3e3]" />
            <div className="space-y-2">
              <a href={qr} download={`menu-${data.slug}-qr.png`} className="btn-secondary">Descargar QR</a>
              <p className="max-w-[260px] text-[12px] text-[#8a8a8a]">Imprímelo en tamaño mínimo de 3 cm para que se lea bien con el celular.</p>
            </div>
          </div>
        )}
        {s.dineIn.enabled && (
          <div className="rounded-lg border border-[#e3e3e3] p-3">
            <p className="text-[13px] font-semibold text-[#303030]">QR por mesa</p>
            <p className="text-[12px] text-[#8a8a8a]">Quien escanee el QR de una mesa pide “en el local” con su número de mesa ya puesto.</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <input className="input-field !w-28" placeholder="Ej. 5" value={table} maxLength={12} onChange={(e) => setTable(e.target.value)} aria-label="Número de mesa" />
              {tableQr && (
                <>
                  <img src={tableQr} alt={`QR de la mesa ${table}`} className="h-16 w-16 rounded border border-[#e3e3e3]" />
                  <a href={tableQr} download={`menu-${data.slug}-mesa-${table.trim()}.png`} className="btn-secondary">
                    Descargar QR mesa {table.trim()}
                  </a>
                </>
              )}
            </div>
          </div>
        )}
      </Section>

      <Section title="Contacto y ubicación" description="Tu WhatsApp recibe cada pedido con el detalle completo.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">WhatsApp para pedidos</label>
            <input className="input-field" value={s.whatsapp} inputMode="numeric" onChange={(e) => set({ whatsapp: e.target.value.replace(/\D/g, "") })} placeholder="593991234567" />
            <p className="mt-1 text-[12px] text-[#8a8a8a]">{s.whatsapp ? <>Los pedidos llegarán a <strong>+{whatsappNumber(s.whatsapp, s.timezone)}</strong></> : "Puedes escribirlo como 0991234567."}</p>
          </div>
          <div>
            <label className="label">Teléfono (opcional)</label>
            <input className="input-field" value={s.phone} maxLength={30} onChange={(e) => set({ phone: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label">Dirección</label>
          <input className="input-field" value={s.address} maxLength={200} onChange={(e) => set({ address: e.target.value })} placeholder="Av. Principal y Calle 2, local 5" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Enlace de Google Maps (opcional)</label>
            <input className="input-field" value={s.mapsUrl} onChange={(e) => set({ mapsUrl: e.target.value })} placeholder="https://maps.app.goo.gl/..." />
          </div>
          <div>
            <label className="label">Instagram (opcional)</label>
            <input className="input-field" value={s.instagram} onChange={(e) => set({ instagram: e.target.value })} placeholder="@turestaurante" />
          </div>
        </div>
      </Section>

      <Section title="Entrega" description="Elige cómo pueden recibir sus pedidos tus clientes.">
        <Check on={s.delivery.enabled} onChange={(v) => set({ delivery: { ...s.delivery, enabled: v } })} label="Delivery" hint="El cliente escribe su dirección." />
        {s.delivery.enabled && (
          <div className="ml-6 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Costo de envío ({s.currencySymbol})</label>
              <input className="input-field" type="number" min="0" step="0.01" value={s.delivery.fee} onChange={(e) => set({ delivery: { ...s.delivery, fee: Number(e.target.value) || 0 } })} />
              <p className="mt-1 text-[12px] text-[#8a8a8a]">Déjalo en 0 si lo confirmas según el sector.</p>
            </div>
            <div>
              <label className="label">Pedido mínimo ({s.currencySymbol})</label>
              <input className="input-field" type="number" min="0" step="0.01" value={s.delivery.minOrder} onChange={(e) => set({ delivery: { ...s.delivery, minOrder: Number(e.target.value) || 0 } })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Nota para el cliente</label>
              <input className="input-field" maxLength={160} value={s.delivery.note} onChange={(e) => set({ delivery: { ...s.delivery, note: e.target.value } })} />
            </div>
          </div>
        )}
        <Check on={s.pickup.enabled} onChange={(v) => set({ pickup: { ...s.pickup, enabled: v } })} label="Retiro en el local" />
        <Check on={s.dineIn.enabled} onChange={(v) => set({ dineIn: { enabled: v } })} label="Pedir para comer en el local" hint="Útil con el QR en las mesas." />
        {noFulfillment && <p className="text-[12px] text-[#8e0b21]">Activa al menos una forma de entrega o nadie podrá pedir.</p>}
      </Section>

      <Section title="Pagos" description="Cobra en línea con tarjeta (Payphone) o al recibir / por transferencia; estos últimos los confirmas tú en el panel.">
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((m) =>
            m === "payphone" && !payphoneReady && !s.paymentMethods.includes(m) ? (
              <Check key={m} on={false} onChange={() => setMsg({ type: "error", text: "Primero configura y activa Payphone (abajo) para cobrar con tarjeta en línea." })} label={PAYMENT_LABELS[m]} hint="Requiere configurar Payphone" />
            ) : (
              <Check key={m} on={s.paymentMethods.includes(m)} onChange={() => togglePayment(m)} label={PAYMENT_LABELS[m]} />
            )
          )}
        </div>
        <PayphoneSettings slug={data.slug} onReadyChange={setPayphoneReady} />
        {(s.paymentMethods.includes("transfer") || s.paymentMethods.includes("deuna")) && (
          <div>
            <label className="label">Datos para transferir</label>
            <textarea className="input-field" rows={3} maxLength={400} value={s.transferInfo} onChange={(e) => set({ transferInfo: e.target.value })} placeholder="Banco, tipo y número de cuenta, titular, cédula/RUC" />
          </div>
        )}
      </Section>

      <Section title="Horario de atención" description="Fuera de horario el menú muestra cuándo vuelves a abrir.">
        <div className="space-y-2">
          {s.hours.map((h, i) => (
            <div key={i} className="flex flex-wrap items-center gap-3">
              <label className="flex w-32 items-center gap-2 text-[13px] text-[#303030]">
                <input type="checkbox" className="h-4 w-4 accent-[#303030]" checked={h.open} onChange={(e) => setDay(i, { open: e.target.checked })} />
                {DAY_LABELS[i]}
              </label>
              {h.open ? (
                <div className="flex items-center gap-2">
                  <input type="time" className="input-field !w-28" value={h.from} onChange={(e) => setDay(i, { from: e.target.value })} />
                  <span className="text-[13px] text-[#8a8a8a]">a</span>
                  <input type="time" className="input-field !w-28" value={h.to} onChange={(e) => setDay(i, { to: e.target.value })} />
                </div>
              ) : (
                <span className="text-[13px] text-[#8a8a8a]">Cerrado</span>
              )}
            </div>
          ))}
        </div>
        <div className="grid gap-4 border-t border-[#ebebeb] pt-4 sm:grid-cols-3">
          <div>
            <label className="label">Zona horaria</label>
            <select className="input-field" value={s.timezone} onChange={(e) => set({ timezone: e.target.value })}>
              {[...new Set([s.timezone, ...TIMEZONES])].map((tz) => <option key={tz} value={tz}>{tz.split("/").pop()?.replace(/_/g, " ")}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Símbolo de moneda</label>
            <input className="input-field" maxLength={4} value={s.currencySymbol} onChange={(e) => set({ currencySymbol: e.target.value })} />
          </div>
          <div>
            <label className="label">Moneda (código)</label>
            <input className="input-field" maxLength={3} value={s.currency} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} />
          </div>
        </div>
      </Section>

      <Section title="Diseño del menú" description="Elige cómo se ve tu menú. Puedes ver cada diseño con tus platos antes de guardar.">
        <div className="grid gap-3 sm:grid-cols-2">
          {MENU_TEMPLATES.map((t) => {
            const on = s.template === t.id;
            return (
              <div key={t.id} className={`rounded-xl border-2 p-2 transition ${on ? "border-[#303030]" : "border-transparent bg-[#f7f7f7] hover:border-[#c9cccf]"}`}>
                <button type="button" onClick={() => pickTemplate(t.id)} className="block w-full text-left" aria-pressed={on}>
                  <TemplateSketch id={t.id} accent={on ? s.accentColor : t.accent} dark={(on ? s.theme : t.theme) === "dark"} />
                  <span className="mt-2 flex items-center justify-between px-1">
                    <span className="text-[13px] font-semibold text-[#303030]">{t.name}</span>
                    {on && <span className="badge badge-success">En uso</span>}
                  </span>
                  <span className="block px-1 text-[12px] leading-snug text-[#616161]">{t.description}</span>
                  <span className="block px-1 pt-0.5 text-[11px] text-[#8a8a8a]">Ideal para: {t.bestFor}</span>
                </button>
                <a href={previewUrl(t.id)} target="_blank" rel="noreferrer" className="mt-1.5 block px-1 text-[12px] font-medium text-[#005bd3] hover:underline">
                  Ver con mis platos ↗
                </a>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-end gap-4 border-t border-[#ebebeb] pt-4">
          <div>
            <label className="label">Color de acento</label>
            <div className="flex items-center gap-2">
              <input type="color" value={s.accentColor} onChange={(e) => set({ accentColor: e.target.value })} className="h-9 w-12 cursor-pointer rounded-lg border border-[#c9cccf]" />
              <input className="input-field !w-28" value={s.accentColor} onChange={(e) => set({ accentColor: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Fondo</label>
            <div className="flex rounded-lg bg-[#ebebeb] p-0.5">
              {(["dark", "light"] as const).map((t) => (
                <button key={t} onClick={() => set({ theme: t })} className={`rounded-md px-3 py-1 text-[13px] font-medium ${s.theme === t ? "bg-white text-[#303030] shadow-sm" : "text-[#616161]"}`}>
                  {t === "dark" ? "Oscuro" : "Claro"}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <label className="label">Anuncio (opcional)</label>
          <input className="input-field" maxLength={160} value={s.announcement} onChange={(e) => set({ announcement: e.target.value })} placeholder="Ej. Jueves de alitas 2x1 · Envío gratis desde $20" />
          <p className="mt-1 text-[12px] text-[#8a8a8a]">Se muestra en una franja animada arriba del menú.</p>
        </div>
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e3e3e3] bg-white/95 backdrop-blur lg:left-[240px]">
        <div className="mx-auto flex max-w-[1000px] items-center justify-end gap-3 px-4 py-3 sm:px-6">
          {msg && <p className={`mr-auto text-[13px] ${msg.type === "ok" ? "text-[#0c5132]" : "text-[#8e0b21]"}`}>{msg.text}</p>}
          {dirty && !msg && <p className="mr-auto text-[13px] text-[#616161]">Tienes cambios sin guardar</p>}
          <button onClick={() => { setData(JSON.parse(initial)); setMsg(null); }} disabled={!dirty || saving} className="btn-secondary">Descartar</button>
          <button onClick={save} disabled={!dirty || saving} className="btn-primary">{saving ? "Guardando..." : "Guardar"}</button>
        </div>
      </div>

      <MediaPicker
        open={picker !== null}
        onClose={() => setPicker(null)}
        onSelect={(url) => {
          if (picker === "logo") setData({ ...data, logoUrl: url });
          else set({ coverUrl: url });
          setPicker(null);
        }}
      />
    </main>
  );
}
