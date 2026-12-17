"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import api from "@/lib/api";
import { REGISTER_JOB, SiteFooter, SiteHeader, display } from "@/components/landing/site";
import {
  CREDENTIAL_TYPES,
  JobPublicProfile,
  categoryLabel,
  dateLabel,
  money,
  unwrap,
} from "@/lib/job";

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "K"
  );
}

function Stars({ rating, className = "" }: { rating: number; className?: string }) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${filled} de 5 estrellas`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < filled ? "fill-[#f29200] text-[#f29200]" : "text-slate-300"}`}
          aria-hidden
        />
      ))}
    </span>
  );
}

function ContactCta({
  label,
  onClick,
  loading,
  variant = "primary",
  className = "",
}: {
  label: string;
  onClick: () => void;
  loading: boolean;
  variant?: "primary" | "light" | "outline";
  className?: string;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-70";
  const styles =
    variant === "light"
      ? "bg-white text-[#201b51] hover:bg-[#f4f1ec] focus-visible:outline-white"
      : variant === "outline"
        ? "border border-white/25 text-white hover:border-white/60 hover:bg-white/10 focus-visible:outline-white"
        : "bg-[#f29200] text-[#201b51] shadow-lg shadow-[#f29200]/25 hover:-translate-y-0.5 hover:bg-[#f7a41a] focus-visible:outline-[#f29200]";
  return (
    <button type="button" onClick={onClick} disabled={loading} className={`${base} ${styles} ${className}`}>
      <MessageCircle className="h-4 w-4" aria-hidden />
      {loading ? "Abriendo conversación..." : label}
    </button>
  );
}

/** `initial`: perfil ya cargado en el servidor; si falta, se pide desde el navegador. */
export function FreelancerProfile({ slug, initial }: { slug: string; initial: JobPublicProfile | null }) {
  const [profile, setProfile] = useState<JobPublicProfile | null>(initial);
  const [loading, setLoading] = useState(!initial);
  const [notFound, setNotFound] = useState(false);
  const [contacting, setContacting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug || initial) return;
    (async () => {
      try {
        setProfile(unwrap<JobPublicProfile>(await api.get(`/job/freelancers/${encodeURIComponent(slug)}`)));
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug, initial]);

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

  if (loading) {
    return (
      <div className={`${display.variable} min-h-screen bg-[#faf8f4]`}>
        <SiteHeader cta={{ href: REGISTER_JOB, label: "Crear cuenta" }} />
        <main className="mx-auto w-full max-w-6xl animate-pulse px-4 py-12 sm:px-6">
          <div className="h-[420px] rounded-[2rem] bg-slate-200/60" />
          <div className="mt-6 h-48 rounded-[2rem] bg-slate-200/40" />
        </main>
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className={`${display.variable} min-h-screen bg-[#faf8f4]`}>
        <SiteHeader cta={{ href: REGISTER_JOB, label: "Crear cuenta" }} />
        <main className="mx-auto w-full max-w-3xl px-4 py-24 text-center sm:px-6">
          <h1 className="font-display text-3xl font-extrabold text-[#201b51]">Perfil no encontrado</h1>
          <p className="mt-2 text-slate-600">Este freelancer ocultó su perfil o el enlace ya no existe.</p>
          <Link
            href="/job/freelancers"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#201b51] px-5 py-2.5 font-semibold text-white"
          >
            Ver directorio <ArrowRight className="h-4 w-4" />
          </Link>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const portfolio = (profile.portfolio || []).filter((item) => item.mediaUrl);
  const reviews = profile.reviews || [];
  const credentials = profile.credentials || [];
  const skills = profile.skills || [];
  const languages = profile.languages || [];
  const firstName = profile.displayName.split(/\s+/)[0] || profile.displayName;
  const category = categoryLabel(profile.category);
  const location = [profile.city, profile.country].filter(Boolean).join(", ");
  const rateLabel = profile.hourlyRate ? `${money(profile.hourlyRate, profile.currency)} / hora` : "A convenir";
  const hasRating = profile.rating > 0;

  const errorNode = contactError ? (
    <p className="mt-3 text-[13px] text-rose-200">
      {contactError}{" "}
      <Link href="/login" className="font-semibold underline">
        Iniciar sesión
      </Link>
      {" · "}
      <Link href={REGISTER_JOB} className="font-semibold underline">
        Crear cuenta
      </Link>
    </p>
  ) : null;

  return (
    <div className={`${display.variable} min-h-screen bg-[#faf8f4]`}>
      <SiteHeader transparent cta={{ href: REGISTER_JOB, label: "Crear cuenta" }} />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#201b51] text-white">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#f29200]/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-32 h-[28rem] w-[28rem] rounded-full bg-[#5b5bd6]/20 blur-3xl" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.7) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />

          <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-4 pb-16 pt-24 sm:px-6 min-[900px]:grid-cols-[1.12fr_.88fr] min-[900px]:items-center min-[900px]:gap-10 min-[900px]:pb-20 min-[900px]:pt-28">
            <div>
              <Link
                href="/job/freelancers"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-white/60 transition hover:text-white"
              >
                ← Volver al directorio
              </Link>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#f29200] px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#201b51]">
                  {category}
                </span>
                {profile.identityVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                    <BadgeCheck className="h-3.5 w-3.5" /> Identidad verificada
                  </span>
                )}
                {hasRating && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/80">
                    <Star className="h-3.5 w-3.5 fill-[#f29200] text-[#f29200]" /> {profile.rating.toFixed(1)} ({profile.ratingCount})
                  </span>
                )}
              </div>

              <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                {profile.displayName}
              </h1>
              <p className="mt-4 max-w-2xl text-xl font-medium leading-snug text-[#f7c977] sm:text-2xl">
                {profile.headline || `${category} para proyectos que necesitan resultados.`}
              </p>
              <p className="mt-5 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-white/70 sm:text-base">
                {(profile.bio || "Perfil profesional en Klibix Job. Conversemos sobre tu proyecto y definamos el mejor camino.").slice(0, 320)}
                {profile.bio && profile.bio.length > 320 ? "…" : ""}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-white/65">
                {location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#f29200]" /> {location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-[#f29200]" /> {rateLabel}
                </span>
                {languages.length > 0 && <span>{languages.slice(0, 3).join(" · ")}</span>}
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ContactCta
                  label={`Hablemos de tu proyecto`}
                  onClick={contact}
                  loading={contacting}
                  className="w-full sm:w-auto"
                />
                <Link
                  href={portfolio.length ? "#proyectos" : "#sobre-mi"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 text-sm font-bold text-white transition hover:border-white/60 hover:bg-white/10"
                >
                  {portfolio.length ? "Ver proyectos" : "Conocer más"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              {errorNode}
              <p className="mt-4 flex items-center gap-2 text-[12px] text-white/45">
                <ShieldCheck className="h-4 w-4" /> Comunicación y pagos protegidos dentro de Klibix Job.
              </p>
            </div>

            {/* Profile card */}
            <aside className="relative mx-auto w-full max-w-sm min-[900px]:mx-0 min-[900px]:ml-auto">
              <div aria-hidden className="absolute -inset-3 rounded-[2.2rem] bg-gradient-to-br from-[#f29200]/35 via-[#f29200]/10 to-transparent blur-xl" />
              <div className="relative rounded-[2rem] border border-white/15 bg-white/[0.07] p-6 shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-4">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={`Foto de ${profile.displayName}`}
                      className="h-20 w-20 rounded-2xl border-2 border-white/20 object-cover"
                    />
                  ) : (
                    <span className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-white/20 bg-[#f29200] text-2xl font-extrabold text-[#201b51]">
                      {initials(profile.displayName)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-bold">{profile.displayName}</p>
                    <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-white/60">{profile.headline || category}</p>
                    <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Disponible para proyectos
                    </span>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-white/45">Tarifa</p>
                    <p className="mt-0.5 text-sm font-bold text-white">{rateLabel}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-white/45">Calificación</p>
                    <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-white">
                      {hasRating ? (
                        <>
                          <Star className="h-3.5 w-3.5 fill-[#f29200] text-[#f29200]" /> {profile.rating.toFixed(1)}
                          <span className="font-normal text-white/50">({profile.ratingCount})</span>
                        </>
                      ) : (
                        "Nuevo"
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-white/45">Proyectos</p>
                    <p className="mt-0.5 text-sm font-bold text-white">{portfolio.length || "—"}</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-white/45">Certificaciones</p>
                    <p className="mt-0.5 text-sm font-bold text-white">{credentials.length || "—"}</p>
                  </div>
                </div>

                <ContactCta
                  label={`Hablar con ${firstName}`}
                  onClick={contact}
                  loading={contacting}
                  className="mt-6 w-full"
                />
                <p className="mt-3 text-center text-[11px] text-white/45">
                  Respuesta por el chat de Klibix Job
                </p>
              </div>
            </aside>
          </div>
        </section>

        {/* Trust strip */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-2 divide-x divide-slate-100 px-4 sm:grid-cols-4 sm:px-6">
            <div className="px-4 py-6 text-center sm:py-7">
              <p className="font-display text-2xl font-extrabold text-[#201b51] sm:text-3xl">
                {hasRating ? profile.rating.toFixed(1) : "—"}
              </p>
              <p className="mt-1 text-[12px] font-medium text-slate-500">Calificación</p>
            </div>
            <div className="px-4 py-6 text-center sm:py-7">
              <p className="font-display text-2xl font-extrabold text-[#201b51] sm:text-3xl">{profile.ratingCount}</p>
              <p className="mt-1 text-[12px] font-medium text-slate-500">Reseñas</p>
            </div>
            <div className="px-4 py-6 text-center sm:py-7">
              <p className="font-display text-2xl font-extrabold text-[#201b51] sm:text-3xl">{portfolio.length}</p>
              <p className="mt-1 text-[12px] font-medium text-slate-500">Proyectos</p>
            </div>
            <div className="px-4 py-6 text-center sm:py-7">
              <p className="font-display text-2xl font-extrabold text-[#201b51] sm:text-3xl">{credentials.length}</p>
              <p className="mt-1 text-[12px] font-medium text-slate-500">Certificaciones</p>
            </div>
          </div>
        </section>

        {/* About + skills */}
        <section id="sobre-mi" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-[1.18fr_.82fr] lg:gap-12">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#f29200]">Sobre mí</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#201b51] sm:text-4xl">
                Trabajo contigo para convertir tu idea en un resultado real
              </h2>
              <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
                {profile.bio || "Este freelancer todavía no escribió su descripción."}
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-3">
                {[
                  { title: "Identidad", text: profile.identityVerified ? "Verificada" : "En proceso", ok: profile.identityVerified },
                  { title: "Correo", text: profile.emailVerified ? "Verificado" : "Pendiente", ok: !!profile.emailVerified },
                  { title: "Pagos", text: "Protegidos en garantía", ok: true },
                ].map((item) => (
                  <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <CheckCircle2 className={`h-5 w-5 ${item.ok ? "text-emerald-600" : "text-slate-300"}`} />
                    <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{item.title}</p>
                    <p className="text-[13px] font-semibold text-slate-800">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <aside className="space-y-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-6">
                <h3 className="font-display text-lg font-bold text-[#201b51]">Habilidades</h3>
                {skills.length === 0 ? (
                  <p className="mt-2 text-[13px] text-slate-500">No indicó habilidades todavía.</p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {skills.map((s) => (
                      <span key={s} className="rounded-lg bg-[#f4f1ec] px-3 py-1.5 text-[12px] font-semibold text-slate-700">
                        {s}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="font-display text-lg font-bold text-[#201b51]">Idiomas</h3>
                  <p className="mt-2 text-[14px] text-slate-700">
                    {languages.length ? languages.join(", ") : "No indicados"}
                  </p>
                </div>
              </div>

              {credentials.length > 0 && (
                <div className="rounded-3xl border border-slate-200 bg-white p-6">
                  <h3 className="font-display text-lg font-bold text-[#201b51]">Certificaciones</h3>
                  <ul className="mt-3 space-y-3">
                    {credentials.map((c) => (
                      <li key={c.id} className="flex gap-3">
                        <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <div>
                          <p className="text-[13px] font-semibold text-slate-800">{c.title}</p>
                          <p className="text-[12px] text-slate-500">
                            {c.issuer} · {CREDENTIAL_TYPES[c.type] || c.type}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          </div>
        </section>

        {/* Portfolio */}
        {portfolio.length > 0 && (
          <section id="proyectos" className="scroll-mt-24 border-y border-slate-200 bg-white">
            <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#f29200]">Portafolio</p>
                  <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#201b51] sm:text-4xl">
                    Proyectos seleccionados
                  </h2>
                </div>
                <p className="max-w-md text-[14px] leading-relaxed text-slate-600">
                  Una muestra del trabajo de {firstName}. Cada proyecto se sube directamente a Klibix; sin enlaces externos.
                </p>
              </div>

              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                {portfolio.map((item, i) => (
                  <figure
                    key={`${item.title}-${i}`}
                    className="group overflow-hidden rounded-3xl border border-slate-200 bg-[#faf8f4]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-slate-900">
                      {item.mediaType === "video" ? (
                        <video
                          src={item.mediaUrl}
                          controls
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={item.mediaUrl}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
                        />
                      )}
                    </div>
                    <figcaption className="p-5">
                      <p className="font-display text-lg font-bold text-[#201b51]">{item.title}</p>
                      {item.description && <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{item.description}</p>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Process */}
        <section id="proceso" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#f29200]">Cómo trabajamos</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#201b51] sm:text-4xl">
              Un proceso claro, de la idea a la entrega
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
              Acuerdas el alcance, el precio y los plazos antes de empezar. El pago queda protegido hasta que apruebas la entrega.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                n: "01",
                title: "Cuéntame tu proyecto",
                text: "Escríbele por el chat de Klibix. Define el objetivo, el alcance y la fecha en la que lo necesitas.",
              },
              {
                n: "02",
                title: "Acordamos alcance y precio",
                text: "Recibes una propuesta con entregables, hitos y presupuesto. Todo queda por escrito antes de avanzar.",
              },
              {
                n: "03",
                title: "Entrega y pago protegido",
                text: "El trabajo se entrega por hitos. El pago se libera cuando apruebas cada entrega.",
              },
            ].map((step) => (
              <div key={step.n} className="rounded-3xl border border-slate-200 bg-white p-6">
                <span className="font-display text-3xl font-extrabold text-[#f29200]">{step.n}</span>
                <h3 className="mt-4 font-display text-lg font-bold text-[#201b51]">{step.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-slate-600">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Reviews / trust */}
        <section id="resenas" className="scroll-mt-24 border-y border-slate-200 bg-[#f4f1ec]/70">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#f29200]">Confianza</p>
                <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#201b51] sm:text-4xl">
                  {reviews.length ? "Lo que dicen sus clientes" : "Trabajar con confianza"}
                </h2>
              </div>
              {hasRating && (
                <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2">
                  <Stars rating={profile.rating} />
                  <span className="text-[13px] font-bold text-[#201b51]">{profile.rating.toFixed(1)}</span>
                  <span className="text-[12px] text-slate-500">({profile.ratingCount})</span>
                </div>
              )}
            </div>

            {reviews.length > 0 ? (
              <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {reviews.slice(0, 6).map((r) => (
                  <blockquote key={r.id} className="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6">
                    <Stars rating={r.rating} />
                    <p className="mt-3 flex-1 text-[14px] leading-relaxed text-slate-700">
                      “{r.comment || "Cliente satisfecho con el trabajo entregado."}”
                    </p>
                    <footer className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#201b51] text-[12px] font-bold text-white">
                        {initials(r.from?.displayName || "Cliente")}
                      </span>
                      <div>
                        <p className="text-[13px] font-semibold text-slate-800">{r.from?.displayName || "Cliente"}</p>
                        <p className="text-[11px] text-slate-500">{dateLabel(r.createdAt)}</p>
                      </div>
                    </footer>
                  </blockquote>
                ))}
              </div>
            ) : (
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {[
                  { icon: ShieldCheck, title: "Pago en garantía", text: "El dinero se libera solo cuando apruebas la entrega." },
                  { icon: BadgeCheck, title: "Identidad revisada", text: "Klibix revisa los documentos de los freelancers." },
                  { icon: MessageCircle, title: "Todo dentro de Klibix", text: "Conversación, acuerdos y entregas en un solo lugar." },
                ].map((item) => (
                  <div key={item.title} className="rounded-3xl border border-slate-200 bg-white p-6">
                    <item.icon className="h-6 w-6 text-[#f29200]" />
                    <h3 className="mt-3 font-display text-lg font-bold text-[#201b51]">{item.title}</h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{item.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* FAQ */}
        <section id="preguntas" className="mx-auto w-full max-w-4xl scroll-mt-24 px-4 py-16 sm:px-6 lg:py-20">
          <div className="text-center">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#f29200]">Preguntas frecuentes</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#201b51] sm:text-4xl">
              Antes de empezar
            </h2>
          </div>

          <div className="mt-8 divide-y divide-slate-200 overflow-hidden rounded-3xl border border-slate-200 bg-white">
            {[
              {
                q: `¿Cómo contrato a ${firstName}?`,
                a: "Escríbele por el chat de Klibix Job, cuéntale qué necesitas y acuerden el alcance. Cuando estén de acuerdo, se crea el contrato con hitos y presupuesto.",
              },
              {
                q: "¿Cuándo se paga?",
                a: "El cliente financia el hito en garantía antes de que empiece el trabajo. El freelancer recibe el pago cuando apruebas la entrega de ese hito.",
              },
              {
                q: "¿Puedo pedir cambios?",
                a: "Sí. Antes de contratar, deja claro el alcance y las revisiones incluidas. Durante la entrega puedes solicitar cambios si algo no cumple lo acordado.",
              },
              {
                q: "¿Puedo contactarlo por fuera de Klibix?",
                a: "No. Para proteger el pago, el contrato y la garantía, toda la comunicación y las entregas se gestionan dentro de Klibix Job.",
              },
              {
                q: "¿Qué pasa si algo sale mal?",
                a: "Klibix media en disputas. Si no se cumple lo acordado, puedes abrir una disputa y el equipo revisa el caso antes de liberar o devolver el pago.",
              },
            ].map((item) => (
              <details key={item.q} className="group px-5 py-4 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-[#201b51] [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-200 text-lg text-slate-500 transition group-open:rotate-45 group-open:border-[#f29200] group-open:text-[#f29200]">
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-3xl text-[14px] leading-relaxed text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative overflow-hidden bg-[#201b51] py-16 text-white sm:py-20">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[#f29200]/25 blur-3xl" />
          <div className="relative mx-auto flex w-full max-w-5xl flex-col items-center px-4 text-center sm:px-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-white/70">
              <Sparkles className="h-3.5 w-3.5 text-[#f29200]" /> Siguiente paso
            </span>
            <h2 className="mt-5 max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              ¿Tienes un proyecto en mente?
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/65 sm:text-base">
              Cuéntale a {firstName} qué necesitas. Acuerden el alcance y empiecen con el pago protegido en garantía.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ContactCta label={`Hablar con ${firstName}`} onClick={contact} loading={contacting} />
              <Link
                href="/job/freelancers"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 text-sm font-bold text-white transition hover:border-white/60 hover:bg-white/10"
              >
                Ver más freelancers <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {errorNode}
            <p className="mt-4 text-[12px] text-white/40">Sin datos de contacto externos. Todo se gestiona dentro de Klibix Job.</p>
          </div>
        </section>
      </main>

      <div className="h-20 min-[900px]:hidden" />
      <SiteFooter />

      {/* Sticky mobile CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur min-[900px]:hidden">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-[#201b51]">{rateLabel}</p>
            <p className="truncate text-[11px] text-slate-500">Pago protegido · {firstName}</p>
          </div>
          <ContactCta label="Contactar" onClick={contact} loading={contacting} className="shrink-0 !px-5 !py-3" />
        </div>
      </div>
    </div>
  );
}
