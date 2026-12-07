"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import {
  BUDGET_TYPES,
  JOB_CATEGORIES,
  JobMe,
  JobProject,
  PROPOSAL_STATUS,
  PROJECT_STATUS,
  budgetLabel,
  categoryLabel,
  dateLabel,
  timeAgo,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";
const label = "mb-1 block text-[13px] font-medium text-[#303030]";
const input = "input-field";

type Filters = { q: string; category: string; budgetType: string; skill: string; saved: boolean };

const emptyFilters: Filters = { q: "", category: "", budgetType: "", skill: "", saved: false };

async function uploadProjectFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res: any = await api.post("/job/files?purpose=project", fd);
  return unwrap<{ id: string }>(res).id;
}

const errorMessage = (e: any, fallback: string) => e?.response?.data?.message || e?.message || fallback;

export default function JobProjectsPage() {
  const [me, setMe] = useState<JobMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Cliente
  const [mine, setMine] = useState<JobProject[]>([]);
  const [mineLoading, setMineLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    skills: "",
    budgetType: "fixed",
    budgetAmount: "",
    deadline: "",
  });
  const [files, setFiles] = useState<File[]>([]);
  const [creating, setCreating] = useState(false);

  // Freelancer
  const [projects, setProjects] = useState<JobProject[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [listLoading, setListLoading] = useState(false);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [applied, setApplied] = useState<Filters>(emptyFilters);
  const [page, setPage] = useState(1);
  const [savingId, setSavingId] = useState<string | null>(null);

  const role = me?.profile?.role;
  const canPublish = !!me?.emailVerified && me?.profile?.identityStatus === "verified";

  useEffect(() => {
    const saved = new URLSearchParams(window.location.search).get("saved") === "1";
    if (saved) {
      setFilters((f) => ({ ...f, saved: true }));
      setApplied((a) => ({ ...a, saved: true }));
    }
    (async () => {
      try {
        setMe(unwrap<JobMe>(await api.get("/job/me")));
      } catch (e: any) {
        setError(errorMessage(e, "No pudimos cargar tu cuenta."));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadMine = useCallback(async () => {
    setMineLoading(true);
    try {
      const res: any = await api.get("/job/projects/mine");
      setMine(unwrap<{ items: JobProject[] }>(res).items || []);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cargar tus proyectos."));
    } finally {
      setMineLoading(false);
    }
  }, []);

  useEffect(() => {
    if (role === "client") loadMine();
  }, [role, loadMine]);

  const loadProjects = useCallback(async (nextPage: number, f: Filters) => {
    setListLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage), limit: "12" });
      if (f.q.trim()) params.set("q", f.q.trim());
      if (f.category) params.set("category", f.category);
      if (f.budgetType) params.set("budgetType", f.budgetType);
      if (f.skill.trim()) params.set("skill", f.skill.trim());
      if (f.saved) params.set("saved", "1");
      const res: any = await api.get(`/job/projects?${params.toString()}`);
      const data = unwrap<{ items: JobProject[]; total: number; page: number; pages: number }>(res);
      setProjects(data.items || []);
      setMeta({ total: data.total || 0, page: data.page || nextPage, pages: data.pages || 1 });
      setError(null);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cargar los proyectos."));
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (role !== "freelancer") return;
    loadProjects(page, applied);
  }, [role, page, applied, loadProjects]);

  const applyFilters = (e?: React.FormEvent) => {
    e?.preventDefault();
    setPage(1);
    setApplied({ ...filters });
  };

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPublish) return setError("Verifica tu correo e identidad antes de publicar proyectos.");
    if (form.title.trim().length < 5) return setError("Escribe un título de al menos 5 caracteres.");
    if (form.description.trim().length < 30) return setError("Describe el proyecto en al menos 30 caracteres.");
    if (!form.category) return setError("Elige una categoría.");
    const amount = Number(form.budgetAmount);
    if (!Number.isFinite(amount) || amount < 1) return setError("Escribe un presupuesto válido.");
    setCreating(true);
    setError(null);
    try {
      const attachmentIds = await Promise.all(files.slice(0, 5).map(uploadProjectFile));
      await api.post("/job/projects", {
        title: form.title,
        description: form.description,
        category: form.category,
        skills: form.skills,
        budgetType: form.budgetType,
        budgetAmount: amount,
        deadline: form.deadline || undefined,
        attachmentIds,
      });
      setForm({ title: "", description: "", category: "", skills: "", budgetType: "fixed", budgetAmount: "", deadline: "" });
      setFiles([]);
      setShowForm(false);
      setNotice("Proyecto publicado. Los freelancers ya pueden enviarte propuestas.");
      await loadMine();
    } catch (err: any) {
      setError(errorMessage(err, "No pudimos publicar el proyecto."));
    } finally {
      setCreating(false);
    }
  };

  const toggleSave = async (project: JobProject) => {
    setSavingId(project.id);
    try {
      const res: any = await api.post(`/job/projects/${project.id}/save`);
      const data = unwrap<{ saved: boolean }>(res);
      setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, saved: data.saved } : p)));
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos guardar el proyecto."));
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1150px] animate-pulse p-4 sm:p-6">
        <div className="mb-6 h-8 w-64 rounded-lg bg-[#e3e3e3]" />
        <div className={`${card} h-48`} />
      </main>
    );
  }

  if (!me?.profile) {
    return (
      <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
        <section className={`${card} p-6`}>
          <h1 className="page-title">Proyectos</h1>
          <p className="page-subtitle">Primero elige si vas a ofrecer tus servicios o a contratar talento.</p>
          <Link href="/dashboard/job" className="btn-primary mt-4 inline-flex">Crear mi perfil</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1150px] p-4 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">{role === "client" ? "Mis proyectos" : "Proyectos abiertos"}</h1>
          <p className="page-subtitle">
            {role === "client"
              ? "Publica lo que necesitas y compara las propuestas que recibas."
              : "Encuentra trabajo, guarda proyectos y envía tu propuesta."}
          </p>
        </div>
        <div className="flex gap-2">
          {role === "client" ? (
            <>
              <a href="/job/freelancers" target="_blank" rel="noreferrer" className="btn-secondary whitespace-nowrap">Ver freelancers ↗</a>
              <button type="button" onClick={() => setShowForm((v) => !v)} className="btn-primary whitespace-nowrap">
                {showForm ? "Cancelar" : "+ Publicar proyecto"}
              </button>
            </>
          ) : (
            <Link href="/dashboard/job/proposals" className="btn-secondary whitespace-nowrap">Mis propuestas</Link>
          )}
        </div>
      </div>

      {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">{notice}</div>}
      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>}

      {role === "client" ? (
        <>
          {(me.emailVerified === false || me.profile.identityStatus !== "verified") && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
              Para publicar proyectos necesitas el correo y la identidad verificados.{" "}
              <Link href="/dashboard/job/verification" className="font-semibold underline">Revisar mi verificación</Link>
            </div>
          )}

          {showForm && (
            <section className={`${card} mb-4 p-5`}>
              <h2 className="text-[15px] font-semibold text-[#303030]">Publicar un proyecto</h2>
              <p className="text-[13px] text-[#616161]">Cuéntale a los freelancers qué necesitas.</p>
              <form onSubmit={createProject} className="mt-4 space-y-3">
                <div>
                  <label className={label}>Título</label>
                  <input className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={150} placeholder="Ej. Diseño de landing page para mi tienda" />
                </div>
                <div>
                  <label className={label}>Descripción</label>
                  <textarea className={input} rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={8000} placeholder="Describe el objetivo, el alcance y lo que esperas recibir." />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={label}>Categoría</label>
                    <select className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <option value="">Elige una categoría</option>
                      {JOB_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={label}>Habilidades (separadas por comas)</label>
                    <input className={input} value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Ej. Figma, HTML, SEO" />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className={label}>Tipo de presupuesto</label>
                    <select className={input} value={form.budgetType} onChange={(e) => setForm({ ...form, budgetType: e.target.value })}>
                      {Object.entries(BUDGET_TYPES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={label}>{form.budgetType === "hourly" ? "Tarifa por hora (USD)" : "Presupuesto total (USD)"}</label>
                    <input type="number" min={1} className={input} value={form.budgetAmount} onChange={(e) => setForm({ ...form, budgetAmount: e.target.value })} placeholder="Ej. 250" />
                  </div>
                  <div>
                    <label className={label}>Fecha límite (opcional)</label>
                    <input type="date" className={input} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className={label}>Adjuntos (opcional, hasta 5)</label>
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))} className="block w-full text-[13px] text-[#616161] file:mr-3 file:rounded-lg file:border-0 file:bg-[#f1f1f1] file:px-3 file:py-2 file:text-[13px] file:font-medium file:text-[#303030]" />
                  {files.length > 0 && <p className="mt-1 text-[12px] text-[#8a8a8a]">{files.map((f) => f.name).join(" · ")}</p>}
                </div>
                <button type="submit" disabled={creating || !canPublish} className="btn-primary text-sm disabled:opacity-60">
                  {creating ? "Publicando..." : "Publicar proyecto"}
                </button>
              </form>
            </section>
          )}

          {mineLoading ? (
            <div className={`${card} p-8 text-center text-[13px] text-[#616161]`}>Cargando tus proyectos...</div>
          ) : mine.length === 0 ? (
            <section className={`${card} p-10 text-center`}>
              <p className="text-[14px] font-medium text-[#303030]">Todavía no publicaste ningún proyecto</p>
              <p className="mt-1 text-[13px] text-[#8a8a8a]">Publica el primero y empieza a recibir propuestas.</p>
              <button type="button" onClick={() => setShowForm(true)} className="btn-primary mt-4">Publicar mi primer proyecto</button>
            </section>
          ) : (
            <ul className="space-y-3">
              {mine.map((p) => {
                const st = PROJECT_STATUS[p.status] || PROJECT_STATUS.closed;
                return (
                  <li key={p.id} className={`${card} p-5`}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/dashboard/job/projects/${p.id}`} className="text-[15px] font-semibold text-[#303030] hover:underline">{p.title}</Link>
                          <span className={`badge ${st.badge}`}>{st.label}</span>
                          <span className="badge">{categoryLabel(p.category)}</span>
                        </div>
                        <p className="mt-1 text-[13px] text-[#616161]">
                          {budgetLabel(p)} · Publicado {timeAgo(p.createdAt)} · {p.deadline ? `Entrega: ${dateLabel(p.deadline)}` : "Sin fecha límite"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[13px] text-[#616161]">{p._count?.proposals ?? 0} propuestas</span>
                        <Link href={`/dashboard/job/projects/${p.id}`} className="btn-secondary text-[13px]">Ver propuestas</Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      ) : (
        <>
          <form onSubmit={applyFilters} className={`${card} mb-4 p-4`}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input className={input} value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Buscar proyectos" />
              <select className={input} value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
                <option value="">Todas las categorías</option>
                {JOB_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
              </select>
              <select className={input} value={filters.budgetType} onChange={(e) => setFilters({ ...filters, budgetType: e.target.value })}>
                <option value="">Cualquier presupuesto</option>
                {Object.entries(BUDGET_TYPES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
              <input className={input} value={filters.skill} onChange={(e) => setFilters({ ...filters, skill: e.target.value })} placeholder="Habilidad (ej. React)" />
              <label className="flex items-center gap-2 text-[13px] text-[#303030]">
                <input type="checkbox" checked={filters.saved} onChange={(e) => setFilters({ ...filters, saved: e.target.checked })} />
                Solo guardados
              </label>
            </div>
            <div className="mt-3 flex gap-2">
              <button type="submit" className="btn-primary text-sm">Buscar</button>
              <button type="button" onClick={() => { const f = { ...emptyFilters }; setFilters(f); setApplied(f); setPage(1); }} className="btn-secondary text-sm">Limpiar</button>
              <span className="ml-auto self-center text-[12px] text-[#8a8a8a]">{meta.total} proyectos</span>
            </div>
          </form>

          {listLoading ? (
            <div className={`${card} p-8 text-center text-[13px] text-[#616161]`}>Cargando proyectos...</div>
          ) : projects.length === 0 ? (
            <section className={`${card} p-10 text-center`}>
              <p className="text-[14px] font-medium text-[#303030]">No hay proyectos con esos filtros</p>
              <p className="mt-1 text-[13px] text-[#8a8a8a]">Prueba con otra categoría o quita los filtros.</p>
            </section>
          ) : (
            <>
              <ul className="space-y-3">
                {projects.map((p) => {
                  const st = PROJECT_STATUS[p.status] || PROJECT_STATUS.closed;
                  const mineStatus = p.myProposalStatus ? PROPOSAL_STATUS[p.myProposalStatus] : null;
                  return (
                    <li key={p.id} className={`${card} p-5`}>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link href={`/dashboard/job/projects/${p.id}`} className="text-[15px] font-semibold text-[#303030] hover:underline">{p.title}</Link>
                            <span className={`badge ${st.badge}`}>{st.label}</span>
                            {mineStatus && <span className={`badge ${mineStatus.badge}`}>Propuesta: {mineStatus.label}</span>}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[13px] text-[#616161]">{p.description}</p>
                          <p className="mt-2 text-[12px] text-[#8a8a8a]">
                            {p.client?.companyName || p.client?.displayName || "Cliente"} · {categoryLabel(p.category)} · Publicado {timeAgo(p.createdAt)}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {(p.skills || []).slice(0, 5).map((s) => <span key={s} className="badge">{s}</span>)}
                          </div>
                        </div>
                        <div className="flex flex-shrink-0 flex-col items-end gap-2">
                          <p className="text-[15px] font-semibold text-[#303030]">{budgetLabel(p)}</p>
                          <p className="text-[12px] text-[#8a8a8a]">{p._count?.proposals ?? 0} propuestas</p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => toggleSave(p)}
                              disabled={savingId === p.id}
                              title={p.saved ? "Quitar de guardados" : "Guardar proyecto"}
                              className={`rounded-lg border px-2.5 py-1.5 text-[13px] ${p.saved ? "border-[#f29200] bg-[#fff7e8] text-[#8a5a00]" : "border-[#d4d4d4] text-[#616161] hover:bg-[#f7f7f7]"} disabled:opacity-60`}
                            >
                              {savingId === p.id ? "..." : p.saved ? "Guardado" : "Guardar"}
                            </button>
                            <Link href={`/dashboard/job/projects/${p.id}`} className="btn-primary text-[13px]">Ver proyecto</Link>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {meta.pages > 1 && (
                <div className="mt-4 flex items-center justify-center gap-2">
                  <button type="button" disabled={meta.page <= 1} onClick={() => setPage((n) => Math.max(1, n - 1))} className="btn-secondary text-sm disabled:opacity-50">Anterior</button>
                  <span className="text-[13px] text-[#616161]">Página {meta.page} de {meta.pages}</span>
                  <button type="button" disabled={meta.page >= meta.pages} onClick={() => setPage((n) => n + 1)} className="btn-secondary text-sm disabled:opacity-50">Siguiente</button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
