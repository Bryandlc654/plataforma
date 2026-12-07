"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { CONTRACT_STATUS, JobContract, dateLabel, money, timeAgo, unwrap } from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";

export default function JobContractsPage() {
  const [items, setItems] = useState<JobContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res: any = await api.get("/job/contracts");
        setItems(unwrap<JobContract[]>(res) || []);
      } catch (e: any) {
        setError(e?.response?.data?.message || "No pudimos cargar tus contratos.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <main className="mx-auto w-full max-w-[1050px] p-4 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Contratos</h1>
          <p className="page-subtitle">Acuerdos con alcance, monto, hitos y aceptación de ambas partes.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/job/messages" className="btn-secondary text-sm">Ir a mensajes</Link>
          <Link href="/dashboard/job/contracts/new" className="btn-primary text-sm">Crear contrato</Link>
        </div>
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>}

      {loading ? (
        <div className={`${card} p-8 text-center text-[13px] text-[#616161]`}>Cargando contratos...</div>
      ) : items.length === 0 ? (
        <section className={`${card} p-10 text-center`}>
          <p className="text-[14px] font-medium text-[#303030]">Todavía no tienes contratos</p>
          <p className="mt-1 text-[13px] text-[#8a8a8a]">Crea uno desde una conversación con la otra parte.</p>
          <Link href="/dashboard/job/messages" className="btn-primary mt-4 inline-flex">Ir a mensajes</Link>
        </section>
      ) : (
        <ul className="space-y-3">
          {items.map((c) => {
            const st = CONTRACT_STATUS[c.status] || CONTRACT_STATUS.draft;
            return (
              <li key={c.id} className={`${card} p-5`}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/dashboard/job/contracts/${c.id}`} className="text-[15px] font-semibold text-[#303030] hover:underline">{c.title}</Link>
                      <span className={`badge ${st.badge}`}>{st.label}</span>
                      <span className="badge">Versión {c.version}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-[#616161]">
                      {c.other.displayName} · {money(c.totalAmount, c.currency)} · {c.milestonesCount ?? c.milestones?.length ?? 0} hitos
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#8a8a8a]">
                      {c.project ? `${c.project.title} · ` : ""}Actualizado {timeAgo(c.updatedAt)}
                      {c.activatedAt ? ` · Activo desde ${dateLabel(c.activatedAt)}` : ""}
                    </p>
                  </div>
                  <Link href={`/dashboard/job/contracts/${c.id}`} className="btn-secondary flex-shrink-0 text-[13px]">Ver contrato</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
