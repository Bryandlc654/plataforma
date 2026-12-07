"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

interface Zone { id: string; name: string; fee: string }
interface ShippingForm {
  deliveryEnabled: boolean;
  fee: string;
  freeFrom: string;
  useZones: boolean;
  zones: Zone[];
  pickupEnabled: boolean;
  pickupAddress: string;
  pickupInstructions: string;
}

const newZoneId = () => `z${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * Envíos de la tienda: tarifa fija o por zonas, envío gratis desde un monto y retiro en tienda.
 * El checkout de la tienda usa esta configuración y el servidor calcula el costo final.
 */
export function ShippingSettings() {
  const [form, setForm] = useState<ShippingForm | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = (raw: any) => {
    const zones = Array.isArray(raw?.delivery?.zones) ? raw.delivery.zones : [];
    setCurrency(raw?.currency || "USD");
    setForm({
      deliveryEnabled: raw?.delivery?.enabled !== false,
      fee: String(raw?.delivery?.fee ?? 0),
      freeFrom: raw?.delivery?.freeFrom ? String(raw.delivery.freeFrom) : "",
      useZones: zones.length > 0,
      zones: zones.map((z: any) => ({ id: String(z.id), name: String(z.name || ""), fee: String(z.fee ?? 0) })),
      pickupEnabled: raw?.pickup?.enabled === true,
      pickupAddress: raw?.pickup?.address || "",
      pickupInstructions: raw?.pickup?.instructions || "",
    });
  };

  useEffect(() => {
    api.get("/shipping/config")
      .then((res: any) => load(res?.data || res))
      .catch(() => load({}));
  }, []);

  if (!form) return <div className="max-w-3xl rounded-2xl border border-[#e6e4ef] bg-white p-6 text-sm text-[#8a8a8a] shadow-sm">Cargando envíos…</div>;

  const set = (patch: Partial<ShippingForm>) => { setForm({ ...form, ...patch }); setSaved(false); };
  const setZone = (id: string, patch: Partial<Zone>) => set({ zones: form.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) });
  const money = (v: string) => formatCurrency(Number(v) || 0, currency);

  const save = async () => {
    setError("");
    setSaving(true);
    try {
      const body = {
        delivery: {
          enabled: form.deliveryEnabled,
          fee: Number(form.fee) || 0,
          freeFrom: form.freeFrom.trim() ? Number(form.freeFrom) : null,
          zones: form.useZones ? form.zones.map((z) => ({ id: z.id, name: z.name.trim(), fee: Number(z.fee) || 0 })) : [],
        },
        pickup: { enabled: form.pickupEnabled, address: form.pickupAddress, instructions: form.pickupInstructions },
      };
      const res: any = await api.put("/shipping/config", body);
      load(res?.data || res);
      setSaved(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || "No se pudo guardar la configuración de envíos");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-4">
      <div className="rounded-2xl border border-[#e6e4ef] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-[#1f1f1f]">Envío a domicilio</h3>
            <p className="mt-1 text-sm text-[#616161]">El cliente escribe su dirección en el checkout y el costo del envío se suma al total.</p>
          </div>
          <label className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-[#303030]">
            <input type="checkbox" checked={form.deliveryEnabled} onChange={(e) => set({ deliveryEnabled: e.target.checked })} className="h-4 w-4" />
            Activar envíos
          </label>
        </div>

        {form.deliveryEnabled && (
          <div className="mt-4 space-y-4 border-t border-[#f1f1f4] pt-4">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => set({ useZones: false })} className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${!form.useZones ? "bg-[var(--color-primary)] text-white" : "bg-[#f1f1f4] text-[#616161] hover:bg-[#e8e8ee]"}`}>Tarifa única</button>
              <button type="button" onClick={() => set({ useZones: true, zones: form.zones.length ? form.zones : [{ id: newZoneId(), name: "", fee: form.fee || "0" }] })} className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${form.useZones ? "bg-[var(--color-primary)] text-white" : "bg-[#f1f1f4] text-[#616161] hover:bg-[#e8e8ee]"}`}>Por zonas</button>
            </div>

            {!form.useZones ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Costo del envío ({currency})</label>
                  <input className="input-field" type="number" min="0" step="0.01" value={form.fee} onChange={(e) => set({ fee: e.target.value })} />
                  <p className="mt-1 text-xs text-[#8a8a8a]">Pon 0 si el envío no tiene costo.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-[#8a8a8a]">El cliente elige su zona (ciudad, sector o provincia) y paga la tarifa de esa zona.</p>
                {form.zones.map((z) => (
                  <div key={z.id} className="flex items-center gap-2">
                    <input className="input-field flex-1" value={z.name} maxLength={80} onChange={(e) => setZone(z.id, { name: e.target.value })} placeholder="Ej.: Quito norte" />
                    <input className="input-field w-28" type="number" min="0" step="0.01" value={z.fee} onChange={(e) => setZone(z.id, { fee: e.target.value })} aria-label={`Costo de ${z.name || "la zona"}`} />
                    <button type="button" onClick={() => set({ zones: form.zones.filter((x) => x.id !== z.id) })} className="rounded-lg px-2 py-2 text-xs font-semibold text-[#c04b4b] hover:bg-red-50">Quitar</button>
                  </div>
                ))}
                <button type="button" onClick={() => set({ zones: [...form.zones, { id: newZoneId(), name: "", fee: "0" }] })} className="text-sm font-semibold text-[var(--color-primary)] hover:underline">+ Agregar zona</button>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Envío gratis desde ({currency})</label>
                <input className="input-field" type="number" min="0" step="0.01" value={form.freeFrom} onChange={(e) => set({ freeFrom: e.target.value })} placeholder="Opcional" />
                <p className="mt-1 text-xs text-[#8a8a8a]">{form.freeFrom ? `Las compras de ${money(form.freeFrom)} o más no pagan envío.` : "Déjalo vacío si el envío siempre se cobra."}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#e6e4ef] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-[#1f1f1f]">Retiro en tienda</h3>
            <p className="mt-1 text-sm text-[#616161]">El cliente compra en línea y pasa a retirar su pedido sin costo de envío.</p>
          </div>
          <label className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-[#303030]">
            <input type="checkbox" checked={form.pickupEnabled} onChange={(e) => set({ pickupEnabled: e.target.checked })} className="h-4 w-4" />
            Activar retiro
          </label>
        </div>
        {form.pickupEnabled && (
          <div className="mt-4 grid gap-4 border-t border-[#f1f1f4] pt-4">
            <div><label className="label">Dirección de retiro</label><input className="input-field" maxLength={300} value={form.pickupAddress} onChange={(e) => set({ pickupAddress: e.target.value })} placeholder="Ej.: Av. Amazonas N34-12, local 3" /></div>
            <div><label className="label">Horario o indicaciones</label><textarea className="input-field resize-none" rows={2} maxLength={300} value={form.pickupInstructions} onChange={(e) => set({ pickupInstructions: e.target.value })} placeholder="Ej.: Lunes a sábado de 10:00 a 18:00. Trae tu número de pedido." /></div>
          </div>
        )}
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="flex items-center gap-3">
        <button type="button" onClick={save} disabled={saving} className="rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-60">{saving ? "Guardando…" : "Guardar envíos"}</button>
        {saved && <span className="text-sm font-medium text-emerald-700">Guardado</span>}
      </div>
      <p className="text-xs text-[#8a8a8a]">Los precios se muestran en {currency}. Cambia la moneda de tu tienda en Configuración.</p>
    </div>
  );
}
