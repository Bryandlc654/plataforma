"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";
import {
  PROPOSAL_STATUS,
  PROJECT_STATUS,
  JobProjectDetail,
  budgetLabel,
  categoryLabel,
  dateLabel,
  money,
  timeAgo,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";
const label = "mb-1 block text-[13px] font-medium text-[#303030]";
const input = "input-field";

const errorMessage = (e: any, fallback: string) => e?.response?.data?.message || e?.message || fallback;

export default function JobProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const router = useRouter();
  const [data, setData] = useState<JobProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [proposal, setProposal] = useState({ amount: "", deliveryDays: "", coverLetter: "" });
  const [proposalSaving, setProposalSaving] = useState(false);
  const [busyProposal, setBusyProposal] = useState<string | null>(null);
  const [projectStatus, setProjectStatus] = useState<string>("");
  const [contacting, setContacting] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const res: any = await api.get(`/job/projects/${id}`);
      const detail = unwrap<JobProjectDetail>(res);
      setData(detail);
      setProjectStatus(detail.project.status);
      setError(null);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cargar el proyecto."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(null), 5000);
  };

  const download = async (fileId: string, name: string | null) => {
    try {
      const res: any = await api.get(`/job/files/${encodeURIComponent(fileId)}`, { responseType: "blob" });
      const blob: Blob = res instanceof Blob ? res : new Blob([res]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name || "adjunto";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos descargar el archivo."));
    }
  };

  const toggleSave = async () => {
    if (!data) return;
    setSaving(true);
    try {
      const res: any = await api.post(`/job/projects/${data.project.id}/save`);
      const result = unwrap<{ saved: boolean }>(res);
      setData({ ...data, saved: result.saved });
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos guardar el proyecto."));
    } finally {
      setSaving(false);
    }
  };

  const openConversation = async (freelancerId?: string) => {
    if (!data) return;
    setContacting(freelancerId || "client");
    setError(null);
    try {
      const res: any = await api.post("/job/conversations", freelancerId ? { projectId: data.project.id, freelancerId } : { projectId: data.project.id });
      const conversation = unwrap<{ id: string }>(res);
      router.push(`/dashboard/job/messages?c=${conversation.id}`);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos abrir la conversación."));
    } finally {
      setContacting(null);
    }
  };

  const submitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    const amount = Number(proposal.amount);
    const deliveryDays = Number(proposal.deliveryDays);
    if (!Number.isFinite(amount) || amount < 1) return setError("Escribe un precio válido.");
    if (!Number.isFinite(deliveryDays) || deliveryDays < 1) return setError("Escribe un plazo válido en días.");
    if (proposal.coverLetter.trim().length < 20) return setError("Escribe una carta de al menos 20 caracteres.");
    setProposalSaving(true);
    setError(null);
    try {
      await api.post(`/job/projects/${data.project.id}/proposals`, { amount, deliveryDays, coverLetter: proposal.coverLetter });
      flash("Propuesta enviada. El cliente podrá compararla con las demás.");
      await load();
    } catch (err: any) {
      setError(errorMessage(err, "No pudimos enviar tu propuesta."));
    } finally {
      setProposalSaving(false);
    }
  };

  const updateProposalStatus = async (proposalId: string, status: "submitted" | "shortlisted" | "discarded") => {
    setBusyProposal(proposalId);
    try {
      await api.post(`/job/proposals/${proposalId}/status`, { status });
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos actualizar la propuesta."));
    } finally {
      setBusyProposal(null);
    }
  };

  const changeProjectStatus = async (status: string) => {
    if (!data) return;
    setBusyProposal("project");
    try {
      await api.put(`/job/projects/${data.project.id}`, { status });
      setProjectStatus(status);
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cambiar el estado del proyecto."));
    } finally {
      setBusyProposal(null);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1050px] animate-pulse p-4 sm:p-6">
        <div className="mb-6 h-8 w-72 rounded-lg bg-[#e3e3e3]" />
        <div className={`${card} h-64`} />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
        <div className={`${card} p-6 text-[13px] text-[#8e0b21]`}>{error || "Proyecto no encontrado."}</div>
        <Link href="/dashboard/job/projects" className="btn-secondary mt-4 inline-flex">Volver a proyectos</Link>
      </main>
    );
  }

  const { project, proposals, myProposal, role } = data;
  const st = PROJECT_STATUS[project.status] || PROJECT_STATUS.closed;
  const isOwner = !!project.isOwner;
  const canPropose = role === "freelancer" && project.status === "open" && !myProposal;

  return (
    <main className="mx-auto w-full max-w-[1050px] p-4 sm:p-6">
      <div className="mb-4">
        <Link href="/dashboard/job/projects" className="text-[13px] font-medium text-[#005bd3] hover:underline">← Proyectos</Link>
      </div>

      {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">{notice}</div>}
      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>}

      <section className={`${card} p-5 sm:p-6`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[22px] font-semibold leading-tight text-[#303030]">{project.title}</h1>
              <span className={`badge ${st.badge}`}>{st.label}</span>
            </div>
            <p className="mt-1 text-[13px] text-[#616161]">
              {project.client?.companyName || project.client?.displayName || "Cliente"} · {categoryLabel(project.category)} · Publicado {timeAgo(project.createdAt)}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-[#303030]">
              <p><span className="font-medium">Presupuesto:</span> {budgetLabel(project)}</p>
              <p><span className="font-medium">Entrega:</span> {project.deadline ? dateLabel(project.deadline) : "Sin fecha límite"}</p>
              <p><span className="font-medium">Propuestas:</span> {project._count?.proposals ?? proposals.length}</p>
            </div>
            {(project.skills || []).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(project.skills || []).map((s) => <span key={s} className="badge">{s}</span>)}
              </div>
            )}
          </div>
          <div className="flex flex-shrink-0 flex-col gap-2 sm:items-end">
            {role === "freelancer" && (
              <button type="button" onClick={() => openConversation()} disabled={contacting === "client"} className="btn-primary text-[13px] disabled:opacity-60">
                {contacting === "client" ? "Abriendo..." : "Contactar al cliente"}
              </button>
            )}
            {role === "freelancer" && (
              <button type="button" onClick={toggleSave} disabled={saving} className={`rounded-lg border px-3 py-1.5 text-[13px] font-medium ${data.saved ? "border-[#f29200] bg-[#fff7e8] text-[#8a5a00]" : "border-[#d4d4d4] text-[#616161] hover:bg-[#f7f7f7]"} disabled:opacity-60`}>
                {saving ? "Guardando..." : data.saved ? "Guardado ✓" : "Guardar proyecto"}
              </button>
            )}
            {isOwner && (
              <select className="input-field w-40" value={projectStatus} onChange={(e) => changeProjectStatus(e.target.value)} disabled={busyProposal === "project"}>
                <option value="open">Abierto</option>
                <option value="paused">Pausado</option>
                <option value="closed">Cerrado</option>
              </select>
            )}
          </div>
        </div>

        <div className="mt-5 whitespace-pre-line text-[14px] leading-relaxed text-[#303030]">{project.description}</div>

        {(project.attachments || []).length > 0 && (
          <div className="mt-5 border-t border-[#ebebeb] pt-4">
            <p className="text-[13px] font-medium text-[#303030]">Adjuntos</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {(project.attachments || []).map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => download(a.fileId, a.name)} className="btn-secondary text-[12px]">
                    {a.name || "Adjunto"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {role === "freelancer" && (
        <section className={`${card} mt-4 p-5`} id="propuesta">
          <h2 className="text-[15px] font-semibold text-[#303030]">Tu propuesta</h2>
          {myProposal ? (
            <div className="mt-3 rounded-lg bg-[#f7f7f7] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[15px] font-semibold text-[#303030]">{money(myProposal.amount, myProposal.currency)} · {myProposal.deliveryDays} días</p>
                <span className={`badge ${PROPOSAL_STATUS[myProposal.status]?.badge || ""}`}>{PROPOSAL_STATUS[myProposal.status]?.label || myProposal.status}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-[13px] text-[#616161]">{myProposal.coverLetter}</p>
            </div>
          ) : canPropose ? (
            <form onSubmit={submitProposal} className="mt-3 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={label}>Tu precio (USD)</label>
                  <input type="number" min={1} className={input} value={proposal.amount} onChange={(e) => setProposal({ ...proposal, amount: e.target.value })} placeholder="Ej. 300" />
                </div>
                <div>
                  <label className={label}>Plazo en días</label>
                  <input type="number" min={1} max={730} className={input} value={proposal.deliveryDays} onChange={(e) => setProposal({ ...proposal, deliveryDays: e.target.value })} placeholder="Ej. 10" />
                </div>
              </div>
              <div>
                <label className={label}>Carta de presentación</label>
                <textarea className={input} rows={5} value={proposal.coverLetter} onChange={(e) => setProposal({ ...proposal, coverLetter: e.target.value })} maxLength={3000} placeholder="Cuéntale al cliente cómo resolverás el proyecto y por qué eres la persona indicada." />
              </div>
              <button type="submit" disabled={proposalSaving} className="btn-primary text-sm disabled:opacity-60">
                {proposalSaving ? "Enviando..." : "Enviar propuesta"}
              </button>
            </form>
          ) : (
            <p className="mt-2 text-[13px] text-[#616161]">
              {project.status === "open" ? "No puedes enviar propuestas a este proyecto." : "Este proyecto ya no recibe propuestas."}
            </p>
          )}
        </section>
      )}

      {isOwner && (
        <section className={`${card} mt-4 p-5`} id="propuestas">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#303030]">Propuestas recibidas</h2>
              <p className="text-[13px] text-[#616161]">Compara precio, plazo y carta antes de preseleccionar.</p>
            </div>
            <span className="badge">{proposals.length}</span>
          </div>

          {proposals.length === 0 ? (
            <p className="mt-4 text-[13px] text-[#8a8a8a]">Todavía no hay propuestas. Comparte el proyecto para recibir más.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {proposals.map((p) => {
                const meta = PROPOSAL_STATUS[p.status] || PROPOSAL_STATUS.submitted;
                const f = p.freelancer;
                return (
                  <li key={p.id} className="rounded-lg border border-[#e3e3e3] p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {f?.publicSlug ? (
                            <a href={`/job/f/${f.publicSlug}`} target="_blank" rel="noreferrer" className="text-[14px] font-semibold text-[#303030] hover:underline">{f.displayName}</a>
                          ) : (
                            <p className="text-[14px] font-semibold text-[#303030]">{f?.displayName || "Freelancer"}</p>
                          )}
                          {f?.identityStatus === "verified" && <span className="badge badge-success">Identidad verificada</span>}
                          <span className={`badge ${meta.badge}`}>{meta.label}</span>
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#616161]">
                          {f?.headline || categoryLabel(f?.category)} {f?.country ? `· ${f.country}` : ""} {f?.hourlyRate ? `· ${money(f.hourlyRate, f.currency)}/h` : ""}
                        </p>
                        {f?.skills && f.skills.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">{f.skills.slice(0, 5).map((s) => <span key={s} className="badge">{s}</span>)}</div>
                        )}
                      </div>
                      <div className="flex flex-shrink-0 flex-col items-end gap-1">
                        <p className="text-[15px] font-semibold text-[#303030]">{money(p.amount, p.currency)}</p>
                        <p className="text-[12px] text-[#616161]">{p.deliveryDays} días · {timeAgo(p.createdAt)}</p>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-[13px] text-[#303030]">{p.coverLetter}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {f && (
                        <button type="button" disabled={contacting === f.id} onClick={() => openConversation(f.id)} className="btn-secondary text-[12px] disabled:opacity-60">
                          {contacting === f.id ? "Abriendo..." : "Enviar mensaje"}
                        </button>
                      )}
                      {p.status !== "shortlisted" && (
                        <button type="button" disabled={busyProposal === p.id} onClick={() => updateProposalStatus(p.id, "shortlisted")} className="btn-primary text-[12px] disabled:opacity-60">Preseleccionar</button>
                      )}
                      {p.status !== "discarded" && (
                        <button type="button" disabled={busyProposal === p.id} onClick={() => updateProposalStatus(p.id, "discarded")} className="rounded-lg border border-[#d4d4d4] px-3 py-1.5 text-[12px] font-medium text-[#c70a24] hover:bg-[#fff1f0] disabled:opacity-60">Descartar</button>
                      )}
                      {p.status !== "submitted" && (
                        <button type="button" disabled={busyProposal === p.id} onClick={() => updateProposalStatus(p.id, "submitted")} className="btn-secondary text-[12px] disabled:opacity-60">Volver a enviada</button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
