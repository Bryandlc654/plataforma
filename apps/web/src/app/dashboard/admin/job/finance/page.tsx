"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import {
  DISPUTE_STATUS,
  WITHDRAWAL_STATUS,
  JobAdminDispute,
  JobAdminRefund,
  JobAdminWithdrawal,
  JobFinanceMetrics,
  dateLabel,
  money,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";

const errorMessage = (e: any, fallback: string) => e?.response?.data?.message || e?.message || fallback;

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className={`${card} p-4`}>
      <p className="text-[12px] font-medium text-[#616161]">{label}</p>
      <p className="mt-1 text-xl font-bold text-[#303030]">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-[#8a8a8a]">{hint}</p>}
    </div>
  );
}

export default function AdminJobFinancePage() {
  const [metrics, setMetrics] = useState<JobFinanceMetrics | null>(null);
  const [withdrawals, setWithdrawals] = useState<JobAdminWithdrawal[]>([]);
  const [disputes, setDisputes] = useState<JobAdminDispute[]>([]);
  const [refunds, setRefunds] = useState<JobAdminRefund[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [m, w, d, r]: any[] = await Promise.all([
        api.get("/job/admin/finance"),
        api.get("/job/admin/withdrawals?status=pending"),
        api.get("/job/admin/disputes?status=open"),
        api.get("/job/admin/refunds"),
      ]);
      setMetrics(unwrap<JobFinanceMetrics>(m));
      setWithdrawals(unwrap<JobAdminWithdrawal[]>(w) || []);
      setDisputes(unwrap<JobAdminDispute[]>(d) || []);
      setRefunds(unwrap<JobAdminRefund[]>(r) || []);
      setError(null);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cargar las métricas de Klibix Job."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(null), 5000);
  };

  const resolveWithdrawal = async (w: JobAdminWithdrawal, action: "paid" | "rejected") => {
    const note = window.prompt(action === "paid" ? "Nota del pago (opcional)" : "Motivo del rechazo (opcional)") || undefined;
    if (action === "rejected" && note === undefined) return;
    setBusy(`w:${w.id}`);
    try {
      await api.post(`/job/admin/withdrawals/${w.id}/resolve`, { action, note });
      flash(action === "paid" ? "Retiro marcado como pagado." : "Retiro rechazado y saldo devuelto.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos actualizar el retiro."));
    } finally {
      setBusy(null);
    }
  };

  const resolveDispute = async (d: JobAdminDispute, action: "release" | "refund") => {
    const resolution = window.prompt("Escribe la decisión que verán las partes");
    if (!resolution || resolution.trim().length < 2) return;
    setBusy(`d:${d.id}`);
    try {
      await api.post(`/job/admin/disputes/${d.id}/resolve`, { action, resolution });
      flash(action === "release" ? "Disputa resuelta: pago liberado." : "Disputa resuelta: reembolso registrado.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos resolver la disputa."));
    } finally {
      setBusy(null);
    }
  };

  const markRefunded = async (paymentId: string) => {
    setBusy(`p:${paymentId}`);
    try {
      await api.post(`/job/admin/payments/${paymentId}/mark-refunded`);
      flash("Reembolso manual marcado como completado.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos marcar el reembolso."));
    } finally {
      setBusy(null);
    }
  };

  const runAutoApprove = async () => {
    setBusy("auto");
    try {
      const res: any = await api.post("/job/admin/deliveries/auto-approve");
      const count = unwrap<number>(res);
      flash(`Aprobación automática ejecutada: ${count || 0} entrega(s).`);
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos ejecutar la aprobación automática."));
    } finally {
      setBusy(null);
    }
  };

  if (loading) {
    return <main className="mx-auto w-full max-w-[1200px] p-4 sm:p-6"><div className={`${card} h-72 animate-pulse`} /></main>;
  }

  return (
    <main className="mx-auto w-full max-w-[1200px] p-4 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Klibix Job · Pagos</h1>
          <p className="page-subtitle">Garantía, comisiones, retiros y disputas.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/admin/job" className="btn-secondary text-sm">Verificaciones</Link>
          <button type="button" onClick={runAutoApprove} disabled={busy === "auto"} className="btn-secondary text-sm disabled:opacity-60">
            {busy === "auto" ? "Ejecutando..." : "Aprobar entregas vencidas"}
          </button>
        </div>
      </div>

      {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">{notice}</div>}
      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>}

      {metrics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Dinero en garantía" value={money(metrics.escrowHeld)} hint="Hitos pagados sin liberar" />
          <Stat label="Comisión de Klibix" value={money(metrics.commissionEarned)} hint={`Liberado bruto: ${money(metrics.releasedGross)}`} />
          <Stat label="Neto a freelancers" value={money(metrics.releasedNet)} hint="Después de comisión" />
          <Stat label="GMV de contratos" value={money(metrics.gmv)} hint={`${metrics.activeContracts} activos · ${metrics.completedContracts} completados`} />
          <Stat label="Retiros pendientes" value={money(metrics.pendingWithdrawals)} hint={`${metrics.pendingWithdrawalsCount} solicitudes`} />
          <Stat label="Retiros pagados" value={money(metrics.paidWithdrawals)} />
          <Stat label="Disputas abiertas" value={String(metrics.openDisputes)} />
          <Stat label="Calificación promedio" value={`${metrics.ratingAverage || 0} / 5`} hint={`${metrics.reviewsCount} reseñas`} />
        </div>
      )}

      <section className={`${card} mt-4 overflow-hidden`}>
        <div className="px-5 py-4">
          <h2 className="text-[15px] font-semibold text-[#303030]">Retiros pendientes</h2>
          <p className="text-[13px] text-[#616161]">Paga desde tu proveedor y luego marca la solicitud como pagada.</p>
        </div>
        {withdrawals.length === 0 ? (
          <p className="border-t border-[#ebebeb] px-5 py-8 text-center text-[13px] text-[#8a8a8a]">No hay retiros pendientes.</p>
        ) : (
          <ul className="divide-y divide-[#ebebeb] border-t border-[#ebebeb]">
            {withdrawals.map((w) => (
              <li key={w.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-[#303030]">{money(w.amount, w.currency)} · {w.method}</p>
                  <p className="text-[12px] text-[#616161]">{w.profile.displayName} · {w.profile.email || "sin correo"}</p>
                  <p className="text-[12px] text-[#303030]"><span className="font-medium">Cuenta:</span> {w.account}</p>
                  <p className="text-[11px] text-[#8a8a8a]">Solicitado {dateLabel(w.requestedAt)}</p>
                </div>
                <div className="flex flex-shrink-0 gap-2">
                  <button type="button" onClick={() => resolveWithdrawal(w, "rejected")} disabled={busy === `w:${w.id}`} className="rounded-lg border border-[#d4d4d4] px-3 py-1.5 text-[12px] font-medium text-[#c70a24] hover:bg-[#fff1f0] disabled:opacity-60">Rechazar</button>
                  <button type="button" onClick={() => resolveWithdrawal(w, "paid")} disabled={busy === `w:${w.id}`} className="btn-primary text-[12px] disabled:opacity-60">{busy === `w:${w.id}` ? "..." : "Marcar pagado"}</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${card} mt-4 overflow-hidden`}>
        <div className="px-5 py-4">
          <h2 className="text-[15px] font-semibold text-[#303030]">Reembolsos pendientes</h2>
          <p className="text-[13px] text-[#616161]">Reembolsos que deben completarse manualmente en la pasarela.</p>
        </div>
        {refunds.length === 0 ? (
          <p className="border-t border-[#ebebeb] px-5 py-8 text-center text-[13px] text-[#8a8a8a]">No hay reembolsos pendientes.</p>
        ) : (
          <ul className="divide-y divide-[#ebebeb] border-t border-[#ebebeb]">
            {refunds.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-[#303030]">{money(r.amount, r.currency)} · {r.provider}</p>
                  <p className="text-[12px] text-[#616161]">{r.contract.title} · {r.milestone.title}</p>
                  <p className="text-[12px] text-[#616161]">Cliente: {r.contract.clientName} · {r.contract.clientEmail || "sin correo"}</p>
                  <p className="text-[11px] text-[#8a8a8a]">Creado {dateLabel(r.createdAt)}</p>
                </div>
                <button type="button" onClick={() => markRefunded(r.id)} disabled={busy === `p:${r.id}`} className="btn-primary text-[12px] disabled:opacity-60">
                  {busy === `p:${r.id}` ? "..." : "Marcar reembolso completado"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${card} mt-4 overflow-hidden`}>
        <div className="px-5 py-4">
          <h2 className="text-[15px] font-semibold text-[#303030]">Disputas abiertas</h2>
          <p className="text-[13px] text-[#616161]">Revisa la conversación y las entregas antes de decidir.</p>
        </div>
        {disputes.length === 0 ? (
          <p className="border-t border-[#ebebeb] px-5 py-8 text-center text-[13px] text-[#8a8a8a]">No hay disputas abiertas.</p>
        ) : (
          <ul className="divide-y divide-[#ebebeb] border-t border-[#ebebeb]">
            {disputes.map((d) => {
              const st = DISPUTE_STATUS[d.status] || DISPUTE_STATUS.open;
              const refundPending = d.milestone?.paymentStatus === "refund_pending" && d.milestone?.paymentId;
              return (
                <li key={d.id} className="px-5 py-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/dashboard/job/contracts/${d.contract.id}`} className="text-[14px] font-semibold text-[#303030] hover:underline">{d.contract.title}</Link>
                        <span className={`badge ${st.badge}`}>{st.label}</span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#616161]">
                        {d.contract.client.displayName} ↔ {d.contract.freelancer.displayName} · {money(d.contract.totalAmount, d.contract.currency)}
                      </p>
                      <p className="mt-2 text-[13px] text-[#303030]"><span className="font-medium">Motivo:</span> {d.reason}</p>
                      {d.details && <p className="mt-1 whitespace-pre-line text-[13px] text-[#616161]">{d.details}</p>}
                      {d.milestone && (
                        <p className="mt-1 text-[12px] text-[#616161]">
                          Hito: {d.milestone.title} · {money(d.milestone.amount, d.contract.currency)} · {d.milestone.escrowStatus}
                          {d.milestone.paymentStatus ? ` · pago ${d.milestone.paymentStatus}` : ""}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-[#8a8a8a]">Abierta por {d.openedBy.displayName} · {dateLabel(d.createdAt)}</p>
                      <div className="mt-2 flex flex-wrap gap-3">
                        <Link href={`/dashboard/job/contracts/${d.contract.id}`} className="text-[12px] font-medium text-[#005bd3] hover:underline">Ver contrato y entregas</Link>
                        {d.contract.conversationId && (
                          <Link href={`/dashboard/job/messages?c=${d.contract.conversationId}`} className="text-[12px] font-medium text-[#005bd3] hover:underline">Ver conversación</Link>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-shrink-0 flex-col gap-2 sm:items-end">
                      {refundPending && d.milestone?.paymentId && (
                        <button type="button" onClick={() => markRefunded(d.milestone!.paymentId!)} disabled={busy === `p:${d.milestone?.paymentId}`} className="btn-secondary text-[12px] disabled:opacity-60">
                          {busy === `p:${d.milestone?.paymentId}` ? "..." : "Marcar reembolso completado"}
                        </button>
                      )}
                      <div className="flex gap-2">
                        <button type="button" onClick={() => resolveDispute(d, "refund")} disabled={busy === `d:${d.id}`} className="rounded-lg border border-[#d4d4d4] px-3 py-1.5 text-[12px] font-medium text-[#c70a24] hover:bg-[#fff1f0] disabled:opacity-60">Reembolsar cliente</button>
                        <button type="button" onClick={() => resolveDispute(d, "release")} disabled={busy === `d:${d.id}`} className="btn-primary text-[12px] disabled:opacity-60">Liberar al freelancer</button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
