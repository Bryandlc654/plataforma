"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { WITHDRAWAL_STATUS, JobWalletSummary, dateLabel, money, timeAgo, unwrap } from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";
const label = "mb-1 block text-[13px] font-medium text-[#303030]";
const input = "input-field";

const errorMessage = (e: any, fallback: string) => e?.response?.data?.message || e?.message || fallback;

export default function JobWalletPage() {
  const [data, setData] = useState<JobWalletSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState({ amount: "", method: "paypal", account: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setData(unwrap<JobWalletSummary>(await api.get("/job/wallet")));
      setError(null);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cargar tu saldo."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const requestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount < 1) return setError("Escribe un monto válido.");
    if (!form.account.trim()) return setError("Escribe la cuenta o correo de destino.");
    setSaving(true);
    setError(null);
    try {
      await api.post("/job/withdrawals", { amount, method: form.method, account: form.account });
      setForm({ amount: "", method: "paypal", account: "" });
      setNotice("Solicitud de retiro enviada. El equipo de Klibix la revisará.");
      await load();
    } catch (err: any) {
      setError(errorMessage(err, "No pudimos solicitar el retiro."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6"><div className={`${card} h-64 animate-pulse`} /></main>;
  }

  return (
    <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Mi saldo</h1>
          <p className="page-subtitle">Lo que liberan los clientes al aprobar tus entregas llega aquí.</p>
        </div>
        <Link href="/dashboard/job/contracts" className="btn-secondary whitespace-nowrap">Ver contratos</Link>
      </div>

      {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">{notice}</div>}
      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>}

      <div className="grid gap-4 sm:grid-cols-2">
        <section className={`${card} p-5`}>
          <p className="text-[13px] font-medium text-[#616161]">Saldo disponible</p>
          <p className="mt-1 text-3xl font-bold text-[#303030]">{money(data?.availableBalance || 0, data?.currency || "USD")}</p>
          <p className="mt-1 text-[12px] text-[#8a8a8a]">Retiro mínimo: USD 10. El equipo paga manualmente a la cuenta que indiques.</p>
        </section>
        <section className={`${card} p-5`}>
          <p className="text-[13px] font-medium text-[#616161]">Cómo funciona</p>
          <ol className="mt-2 space-y-1 text-[13px] text-[#616161]">
            <li>1. El cliente paga el hito y queda en garantía.</li>
            <li>2. Entregas y el cliente aprueba (o se aprueba sola).</li>
            <li>3. El neto se libera a tu saldo y puedes retirarlo.</li>
          </ol>
        </section>
      </div>

      <section className={`${card} mt-4 p-5`}>
        <h2 className="text-[15px] font-semibold text-[#303030]">Solicitar retiro</h2>
        <form onSubmit={requestWithdrawal} className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label className={label}>Monto (USD)</label>
            <input type="number" min={10} step="0.01" className={input} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Ej. 50" />
          </div>
          <div>
            <label className={label}>Método</label>
            <select className={input} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
              <option value="paypal">PayPal</option>
              <option value="payphone">Payphone</option>
              <option value="bank">Transferencia bancaria</option>
            </select>
          </div>
          <div>
            <label className={label}>Cuenta o correo</label>
            <input className={input} value={form.account} onChange={(e) => setForm({ ...form, account: e.target.value })} maxLength={150} placeholder="Correo, teléfono o cuenta" />
          </div>
          <div className="sm:col-span-3">
            <button type="submit" disabled={saving || (data?.availableBalance || 0) < 10} className="btn-primary text-sm disabled:opacity-60">{saving ? "Enviando..." : "Solicitar retiro"}</button>
          </div>
        </form>
      </section>

      <section className={`${card} mt-4 overflow-hidden`}>
        <div className="px-5 py-4">
          <h2 className="text-[15px] font-semibold text-[#303030]">Retiros</h2>
          <p className="text-[13px] text-[#616161]">El equipo confirma aquí cuando realiza el pago.</p>
        </div>
        {(data?.withdrawals?.length || 0) === 0 ? (
          <p className="border-t border-[#ebebeb] px-5 py-8 text-center text-[13px] text-[#8a8a8a]">Todavía no solicitaste retiros.</p>
        ) : (
          <ul className="divide-y divide-[#ebebeb] border-t border-[#ebebeb]">
            {(data?.withdrawals || []).map((w) => {
              const st = WITHDRAWAL_STATUS[w.status] || WITHDRAWAL_STATUS.pending;
              return (
                <li key={w.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-[13px] font-medium text-[#303030]">{money(w.amount, w.currency)} · {w.method} ·••{w.accountHint}</p>
                    <p className="text-[12px] text-[#616161]">Solicitado {timeAgo(w.requestedAt)}{w.resolvedAt ? ` · Resuelto ${dateLabel(w.resolvedAt)}` : ""}</p>
                    {w.note && <p className="text-[12px] text-[#8e0b21]">{w.note}</p>}
                  </div>
                  <span className={`badge ${st.badge} self-start`}>{st.label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={`${card} mt-4 overflow-hidden`}>
        <div className="px-5 py-4">
          <h2 className="text-[15px] font-semibold text-[#303030]">Movimientos</h2>
        </div>
        {(data?.ledger?.length || 0) === 0 ? (
          <p className="border-t border-[#ebebeb] px-5 py-8 text-center text-[13px] text-[#8a8a8a]">Cuando liberen un hito verás el movimiento aquí.</p>
        ) : (
          <ul className="divide-y divide-[#ebebeb] border-t border-[#ebebeb]">
            {(data?.ledger || []).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p className="text-[13px] text-[#303030]">{e.description}</p>
                  <p className="text-[11px] text-[#8a8a8a]">{dateLabel(e.createdAt)}</p>
                </div>
                <span className={`text-[13px] font-semibold ${e.amount >= 0 ? "text-[#0c5132]" : "text-[#8e0b21]"}`}>
                  {e.amount >= 0 ? "+" : ""}{money(e.amount, e.currency)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
