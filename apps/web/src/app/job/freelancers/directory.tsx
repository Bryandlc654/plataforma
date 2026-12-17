"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { REGISTER_JOB, SiteFooter, SiteHeader, display } from "@/components/landing/site";
import {
  JOB_CATEGORIES,
  JobDirectory,
  JobPublicProfile,
  categoryLabel,
  money,
  unwrap,
} from "@/lib/job";

type Filters = { q: string; category: string; country: string; skill: string; minRate: string; maxRate: string; verified: boolean };

const emptyFilters: Filters = { q: "", category: "", country: "", skill: "", minRate: "", maxRate: "", verified: false };

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "K";
}

function FreelancerCard({ p }: { p: JobPublicProfile }) {
  return (
    <Link
      href={`/job/f/${p.publicSlug}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
    >
      <div className="flex items-start gap-3">
        {p.avatarUrl ? (
          <img src={p.avatarUrl} alt="" className="h-12 w-12 rounded-xl object-cover" />
        ) : (
          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-[#201b51] text-[14px] font-bold text-white">{initials(p.displayName)}</span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold text-[#201b51] group-hover:underline">{p.displayName}</p>
          <p className="line-clamp-2 text-[13px] text-slate-600">{p.headline || categoryLabel(p.category)}</p>
          <p className="mt-0.5 text-[12px] text-slate-500">{[p.city, p.country].filter(Boolean).join(", ") || "Sin ubicación"}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {p.identityVerified && <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Identidad verificada</span>}
        {p.credentialsVerified > 0 && <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">{p.credentialsVerified} certificaciones</span>}
        {p.rating > 0 && <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">{p.rating} ★ ({p.ratingCount})</span>}
        {p.emailVerified && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">Correo verificado</span>}
      </div>
      <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-slate-600">{p.bio || "Este freelancer todavía no escribió su descripción."}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {p.skills.slice(0, 4).map((s) => <span key={s} className="rounded-md bg-[#f4f1ec] px-2 py-0.5 text-[11px] font-medium text-slate-700">{s}</span>)}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-[13px] font-semibold text-[#201b51]">{p.hourlyRate ? `${money(p.hourlyRate, p.currency)} / hora` : "Tarifa a convenir"}</span>
        <span className="text-[13px] font-medium text-[#f29200]">Ver perfil →</span>
      </div>
    </Link>
  );
}

/** `initial`: primera página ya cargada en el servidor, para que los perfiles estén en el HTML. */
export function FreelancersDirectory({ initial }: { initial: JobDirectory | null }) {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [applied, setApplied] = useState<Filters>(emptyFilters);
  const [data, setData] = useState<JobDirectory | null>(initial);
  const [loading, setLoading] = useState(!initial);
  const skipFirstLoad = useRef(!!initial);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (nextPage: number, f: Filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage), limit: "12" });
      if (f.q.trim()) params.set("q", f.q.trim());
      if (f.category) params.set("category", f.category);
      if (f.country.trim()) params.set("country", f.country.trim());
      if (f.skill.trim()) params.set("skill", f.skill.trim());
      if (f.minRate.trim()) params.set("minRate", f.minRate.trim());
      if (f.maxRate.trim()) params.set("maxRate", f.maxRate.trim());
      if (f.verified) params.set("verified", "1");
      const res: any = await api.get(`/job/freelancers?${params.toString()}`);
      setData(unwrap<JobDirectory>(res));
      setError(null);
    } catch (e: any) {
      setError(e?.response?.data?.message || "No pudimos cargar el directorio.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // La referencia a los filtros vacíos identifica la carga inicial (también con el doble efecto de desarrollo).
    if (skipFirstLoad.current && page === 1 && applied === emptyFilters) return;
    skipFirstLoad.current = false;
    load(page, applied);
  }, [page, applied, load]);

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setApplied({ ...filters });
  };

  return (
    <div className={`${display.variable} min-h-screen bg-[#faf8f4]`}>
      <SiteHeader cta={{ href: REGISTER_JOB, label: "Ofrecer mis servicios" }} />
      <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-[13px] font-bold uppercase tracking-[0.2em] text-[#f29200]">Klibix Job</p>
          <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-[#201b51] sm:text-5xl">Encuentra freelancers en Ecuador</h1>
          <p className="mt-3 text-lg text-slate-600">Diseño, desarrollo, marketing y más. Compara perfiles, especialidades y tarifas, y filtra por identidad verificada.</p>
        </div>

        <form onSubmit={apply} className="mt-8 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <input className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#201b51]" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Nombre o especialidad" />
          <select className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#201b51]" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
            <option value="">Todas las categorías</option>
            {JOB_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
          </select>
          <input className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#201b51]" value={filters.country} onChange={(e) => setFilters({ ...filters, country: e.target.value })} placeholder="País" />
          <input className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#201b51]" value={filters.skill} onChange={(e) => setFilters({ ...filters, skill: e.target.value })} placeholder="Habilidad (ej. React)" />
          <input type="number" min={1} className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#201b51]" value={filters.minRate} onChange={(e) => setFilters({ ...filters, minRate: e.target.value })} placeholder="Tarifa mínima (USD/h)" />
          <input type="number" min={1} className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#201b51]" value={filters.maxRate} onChange={(e) => setFilters({ ...filters, maxRate: e.target.value })} placeholder="Tarifa máxima (USD/h)" />
          <div className="flex items-center justify-between gap-2 sm:col-span-2">
            <label className="flex items-center gap-2 text-[13px] text-slate-700">
              <input type="checkbox" checked={filters.verified} onChange={(e) => setFilters({ ...filters, verified: e.target.checked })} />
              Solo identidades verificadas
            </label>
            <button type="submit" className="rounded-xl bg-[#201b51] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2c2668]">Buscar</button>
          </div>
        </form>

        {error && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {loading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />)}
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-[#201b51]">No encontramos freelancers con esos filtros</p>
            <p className="mt-1 text-sm text-slate-600">Prueba con otra categoría o quita la verificación.</p>
          </div>
        ) : (
          <>
            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm text-slate-600">{data.total} freelancers</p>
              <p className="text-sm text-slate-500">Página {data.page} de {data.pages}</p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((p) => <FreelancerCard key={p.id} p={p} />)}
            </div>
            {data.pages > 1 && (
              <div className="mt-8 flex justify-center gap-2">
                <button type="button" disabled={data.page <= 1} onClick={() => setPage((n) => Math.max(1, n - 1))} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Anterior</button>
                <button type="button" disabled={data.page >= data.pages} onClick={() => setPage((n) => n + 1)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40">Siguiente</button>
              </div>
            )}
          </>
        )}

        <section className="mt-14 rounded-3xl bg-[#201b51] px-6 py-10 text-center text-white sm:px-12">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">¿Eres freelancer?</h2>
          <p className="mx-auto mt-2 max-w-xl text-white/70">Crea tu perfil gratis, verifica tu identidad y empieza a recibir propuestas de clientes.</p>
          <Link href={REGISTER_JOB} className="mt-5 inline-flex rounded-xl bg-[#f29200] px-6 py-3 font-semibold text-[#201b51] hover:bg-[#f7a41a]">Crear mi perfil gratis</Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
