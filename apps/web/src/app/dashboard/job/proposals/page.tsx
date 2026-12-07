"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import {
  PROPOSAL_STATUS,
  PROJECT_STATUS,
  JobProposal,
  money,
  timeAgo,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";

export default function JobProposalsPage() {
  const [items, setItems] = useState<JobProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res: any = await api.get("/job/proposals/mine");
        setItems(unwrap<{ items: JobProposal[] }>(res).items || []);
      } catch (e: any) {
        setError(e?.response?.data?.message || "No pudimos cargar tus propuestas.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <main className="mx-auto w-full max-w-[1000px] p-4 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Mis propuestas</h1>
          <p className="page-subtitle">Sigue el estado de las propuestas que enviaste.</p>
        </div>
        <Link href="/dashboard/job/projects" className="btn-primary whitespace-nowrap">Buscar proyectos</Link>
      </div>

      {loading ? (
        <div className={`${card} p-8 text-center text-[13px] text-[#616161]`}>Cargando propuestas...</div>
      ) : error ? (
        <div className={`${card} p-6 text-[13px] text-[#8e0b21]`}>{error}</div>
      ) : items.length === 0 ? (
        <section className={`${card} p-10 text-center`}>
          <p className="text-[14px] font-medium text-[#303030]">Todavía no enviaste propuestas</p>
          <p className="mt-1 text-[13px] text-[#8a8a8a]">Explora los proyectos abiertos y envía la primera.</p>
          <Link href="/dashboard/job/projects" className="btn-primary mt-4 inline-flex">Ver proyectos abiertos</Link>
        </section>
      ) : (
        <ul className="space-y-3">
          {items.map((p) => {
            const st = PROPOSAL_STATUS[p.status] || PROPOSAL_STATUS.submitted;
            const project = p.project;
            const projectSt = project ? PROJECT_STATUS[project.status] || PROJECT_STATUS.closed : null;
            return (
              <li key={p.id} className={`${card} p-5`}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {project ? (
                        <Link href={`/dashboard/job/projects/${project.id}`} className="text-[15px] font-semibold text-[#303030] hover:underline">
                          {project.title}
                        </Link>
                      ) : (
                        <p className="text-[15px] font-semibold text-[#303030]">Proyecto</p>
                      )}
                      <span className={`badge ${st.badge}`}>{st.label}</span>
                      {projectSt && <span className={`badge ${projectSt.badge}`}>Proyecto: {projectSt.label}</span>}
                    </div>
                    <p className="mt-1 text-[13px] text-[#616161]">
                      Tu propuesta: {money(p.amount, p.currency)} · {p.deliveryDays} días · enviada {timeAgo(p.createdAt)}
                    </p>
                    <p className="mt-2 line-clamp-2 text-[13px] text-[#616161]">{p.coverLetter}</p>
                  </div>
                  {project && (
                    <Link href={`/dashboard/job/projects/${project.id}`} className="btn-secondary flex-shrink-0 text-[13px]">Ver proyecto</Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
