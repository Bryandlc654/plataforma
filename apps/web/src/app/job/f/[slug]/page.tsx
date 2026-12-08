"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import { REGISTER_JOB, SiteFooter, SiteHeader, display } from "@/components/landing/site";
import {
  CREDENTIAL_TYPES,
  JobPublicProfile,
  categoryLabel,
  money,
  unwrap,
} from "@/lib/job";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "K";
}

export default function JobPublicProfilePage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;
  const [profile, setProfile] = useState<JobPublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [contacting, setContacting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        setProfile(unwrap<JobPublicProfile>(await api.get(`/job/freelancers/${encodeURIComponent(slug)}`)));
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  if (loading) {
    return (
      <div className={`${display.variable} min-h-screen bg-[#faf8f4]`}>
        <SiteHeader cta={{ href: REGISTER_JOB, label: "Crear cuenta" }} />
        <main className="mx-auto w-full max-w-5xl animate-pulse px-4 py-12 sm:px-6">
          <div className="h-48 rounded-3xl bg-slate-200/60" />
          <div className="mt-4 h-64 rounded-3xl bg-slate-200/60" />
        </main>
      </div>
    );
  }

  const contact = async () => {
    if (!profile) return;
    setContacting(true);
    setContactError(null);
    try {
      const res: any = await api.post("/job/conversations", { freelancerSlug: profile.publicSlug });
      const conversation = unwrap<{ id: string }>(res);
      window.location.href = `/dashboard/job/messages?c=${conversation.id}`;
    } catch (e: any) {
      const status = e?.response?.status;
      setContactError(
        status === 401
          ? "Inicia sesión o crea una cuenta de cliente para contactar."
          : e?.response?.data?.message || "No pudimos abrir la conversación.",
      );
    } finally {
      setContacting(false);
    }
  };

  if (notFound || !profile) {
    return (
      <div className={`${display.variable} min-h-screen bg-[#faf8f4]`}>
        <SiteHeader cta={{ href: REGISTER_JOB, label: "Crear cuenta" }} />
        <main className="mx-auto w-full max-w-3xl px-4 py-20 text-center sm:px-6">
          <h1 className="font-display text-3xl font-extrabold text-[#201b51]">Perfil no encontrado</h1>
          <p className="mt-2 text-slate-600">Este freelancer ocultó su perfil o el enlace ya no existe.</p>
          <Link href="/job/freelancers" className="mt-6 inline-flex rounded-xl bg-[#201b51] px-5 py-2.5 font-semibold text-white">Ver directorio</Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className={`${display.variable} min-h-screen bg-[#faf8f4]`}>
      <SiteHeader cta={{ href: REGISTER_JOB, label: "Crear cuenta" }} />
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/job/freelancers" className="text-[13px] font-medium text-[#201b51] hover:underline">← Volver al directorio</Link>

        <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white">
          <div className="h-24 bg-[#201b51]" />
          <div className="px-6 pb-6 sm:px-8">
            <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt="" className="h-24 w-24 rounded-2xl border-4 border-white object-cover shadow" />
                ) : (
                  <span className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-white bg-[#f29200] text-2xl font-extrabold text-[#201b51] shadow">{initials(profile.displayName)}</span>
                )}
                <div className="pb-1">
                  <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#201b51]">{profile.displayName}</h1>
                  <p className="text-slate-600">{profile.headline || categoryLabel(profile.category)}</p>
                  <p className="mt-1 text-sm text-slate-500">{[profile.city, profile.country].filter(Boolean).join(", ") || "Sin ubicación"}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pb-1">
                {profile.identityVerified && <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-[12px] font-semibold text-emerald-700">Identidad verificada</span>}
                {profile.emailVerified && <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-600">Correo verificado</span>}
                {profile.credentialsVerified > 0 && <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-[12px] font-semibold text-blue-700">{profile.credentialsVerified} certificaciones</span>}
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-[#faf8f4] p-3">
                <p className="text-[12px] font-medium text-slate-500">Tarifa</p>
                <p className="text-[15px] font-semibold text-[#201b51]">{profile.hourlyRate ? `${money(profile.hourlyRate, profile.currency)} / hora` : "A convenir"}</p>
              </div>
              <div className="rounded-xl bg-[#faf8f4] p-3">
                <p className="text-[12px] font-medium text-slate-500">Categoría</p>
                <p className="text-[15px] font-semibold text-[#201b51]">{categoryLabel(profile.category)}</p>
              </div>
              <div className="rounded-xl bg-[#faf8f4] p-3">
                <p className="text-[12px] font-medium text-slate-500">Calificación</p>
                <p className="text-[15px] font-semibold text-[#201b51]">
                  {profile.rating > 0 ? `${profile.rating} / 5 ★ (${profile.ratingCount})` : "Sin reseñas"}
                </p>
              </div>
              <div className="rounded-xl bg-[#faf8f4] p-3">
                <p className="text-[12px] font-medium text-slate-500">Idiomas</p>
                <p className="text-[15px] font-semibold text-[#201b51]">{profile.languages.length ? profile.languages.join(", ") : "No indicados"}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={contact}
                disabled={contacting}
                className="inline-flex items-center justify-center rounded-xl bg-[#f29200] px-5 py-3 font-semibold text-[#201b51] transition hover:bg-[#f7a41a] disabled:opacity-60"
              >
                {contacting ? "Abriendo..." : "Contactar"}
              </button>
              <Link href="/job/freelancers" className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">
                Ver más freelancers
              </Link>
            </div>
            {contactError && (
              <p className="mt-3 text-[13px] text-[#8e0b21]">
                {contactError}{" "}
                <Link href="/login" className="font-semibold underline">Iniciar sesión</Link>
                {" · "}
                <Link href={REGISTER_JOB} className="font-semibold underline">Crear cuenta</Link>
              </p>
            )}
          </div>
        </section>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-xl font-bold text-[#201b51]">Sobre mí</h2>
              <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-slate-700">{profile.bio || "Este freelancer todavía no escribió su descripción."}</p>
            </section>

            {profile.portfolio.filter((item) => item.mediaUrl).length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#201b51]">Proyectos</h2>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  {profile.portfolio.filter((item) => item.mediaUrl).map((item, i) => (
                    <figure key={`${item.title}-${i}`} className="overflow-hidden rounded-xl border border-slate-100">
                      {item.mediaType === "video" ? (
                        <video src={item.mediaUrl} controls playsInline preload="metadata" className="aspect-video w-full bg-black object-cover" />
                      ) : (
                        <img src={item.mediaUrl} alt={item.title} loading="lazy" className="aspect-video w-full object-cover" />
                      )}
                      <figcaption className="p-3">
                        <p className="font-semibold text-[#201b51]">{item.title}</p>
                        {item.description && <p className="mt-0.5 text-[13px] text-slate-600">{item.description}</p>}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {(profile.credentials?.length || 0) > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-display text-xl font-bold text-[#201b51]">Certificaciones verificadas</h2>
                <ul className="mt-3 divide-y divide-slate-100">
                  {(profile.credentials || []).map((c) => (
                    <li key={c.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-800">{c.title}</p>
                        <p className="text-[13px] text-slate-600">{c.issuer} · {CREDENTIAL_TYPES[c.type] || c.type}</p>
                      </div>
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Verificada</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(profile.reviews?.length || 0) > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-[#201b51]">Reseñas de clientes</h2>
                  <span className="text-[13px] font-semibold text-[#f29200]">
                    {profile.rating > 0 ? `${profile.rating} / 5 ★ (${profile.ratingCount})` : ""}
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-slate-100">
                  {(profile.reviews || []).map((r) => (
                    <li key={r.id} className="py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] font-semibold text-slate-800">{r.from?.displayName || "Cliente"}</p>
                        <span className="text-[#f29200]">{"★".repeat(Math.max(0, Math.min(5, Math.round(r.rating))))}{"☆".repeat(5 - Math.max(0, Math.min(5, Math.round(r.rating))))}</span>
                      </div>
                      {r.comment && <p className="mt-1 whitespace-pre-line text-[13px] text-slate-600">{r.comment}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#201b51]">Habilidades</h2>
              {profile.skills.length === 0 ? (
                <p className="mt-2 text-[13px] text-slate-500">No indicó habilidades todavía.</p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.skills.map((s) => <span key={s} className="rounded-md bg-[#f4f1ec] px-2 py-1 text-[12px] font-medium text-slate-700">{s}</span>)}
                </div>
              )}
            </section>
            <section className="rounded-2xl bg-[#201b51] p-6 text-white">
              <h2 className="font-display text-lg font-bold">¿Tienes un proyecto?</h2>
              <p className="mt-1 text-[13px] text-white/70">Crea tu cuenta de cliente, verifica tu identidad y publica el proyecto.</p>
              <Link href={REGISTER_JOB} className="mt-4 inline-flex rounded-xl bg-[#f29200] px-4 py-2.5 text-sm font-semibold text-[#201b51] hover:bg-[#f7a41a]">Publicar un proyecto</Link>
            </section>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
