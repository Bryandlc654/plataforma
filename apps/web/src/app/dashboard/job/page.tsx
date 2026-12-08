"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { useConfirm } from "@/components/providers/confirm-provider";
import {
  CREDENTIAL_TYPES,
  DOCUMENT_TYPES,
  JOB_CATEGORIES,
  JOB_ROLE_LABELS,
  JobCredential,
  JobMe,
  JobPortfolioItem,
  JobRole,
  STATUS_META,
  categoryLabel,
  splitList,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";
const label = "mb-1 block text-[13px] font-medium text-[#303030]";

interface ProfileForm {
  displayName: string;
  headline: string;
  bio: string;
  category: string;
  skills: string;
  languages: string;
  hourlyRate: string;
  companyName: string;
  country: string;
  city: string;
  avatarUrl: string;
  portfolio: JobPortfolioItem[];
}

function emptyForm(): ProfileForm {
  return {
    displayName: "",
    headline: "",
    bio: "",
    category: "",
    skills: "",
    languages: "",
    hourlyRate: "",
    companyName: "",
    country: "",
    city: "",
    avatarUrl: "",
    portfolio: [],
  };
}

function formFrom(me: JobMe): ProfileForm {
  const p = me.profile;
  if (!p) return emptyForm();
  return {
    displayName: p.displayName || "",
    headline: p.headline || "",
    bio: p.bio || "",
    category: p.category || "",
    skills: Array.isArray(p.skills) ? p.skills.join(", ") : "",
    languages: Array.isArray(p.languages) ? p.languages.join(", ") : "",
    hourlyRate: p.hourlyRate === null || p.hourlyRate === undefined ? "" : String(p.hourlyRate),
    companyName: p.companyName || "",
    country: p.country || "",
    city: p.city || "",
    avatarUrl: p.avatarUrl || "",
    portfolio: Array.isArray(p.portfolio)
      ? p.portfolio.filter((i) => i.mediaUrl).map((i) => ({ ...i }))
      : [],
  };
}

async function uploadFile(file: File, purpose: "identity" | "credential"): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res: any = await api.post(`/job/files?purpose=${purpose}`, fd);
  return unwrap<{ id: string }>(res).id;
}

async function uploadPortfolioFile(file: File): Promise<{ url: string; type: "image" | "video" }> {
  const fd = new FormData();
  fd.append("file", file);
  const res: any = await api.post("/job/portfolio/media", fd);
  return unwrap<{ url: string; type: "image" | "video" }>(res);
}

const errorMessage = (e: any, fallback: string) =>
  e?.response?.data?.message || e?.message || fallback;

export default function JobHomePage() {
  const { confirm } = useConfirm();
  const [me, setMe] = useState<JobMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [welcome, setWelcome] = useState(false);

  // Onboarding (primer ingreso)
  const [role, setRole] = useState<JobRole>("freelancer");
  const [startName, setStartName] = useState("");
  const [startCategory, setStartCategory] = useState("");
  const [startCompany, setStartCompany] = useState("");
  const [starting, setStarting] = useState(false);

  // Perfil
  const [form, setForm] = useState<ProfileForm>(emptyForm());
  const [savingProfile, setSavingProfile] = useState(false);

  // Certificaciones
  const [showCredentialForm, setShowCredentialForm] = useState(false);
  const [cred, setCred] = useState({
    type: "certification",
    title: "",
    issuer: "",
    issuedAt: "",
    expiresAt: "",
    credentialId: "",
    credentialUrl: "",
  });
  const [credFile, setCredFile] = useState<File | null>(null);
  const [savingCredential, setSavingCredential] = useState(false);
  const credFileRef = useRef<HTMLInputElement>(null);

  // Identidad
  const [showIdentityForm, setShowIdentityForm] = useState(false);
  const [identity, setIdentity] = useState({
    documentType: "dni",
    documentNumber: "",
    country: "",
    fullName: "",
    birthDate: "",
  });
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [savingIdentity, setSavingIdentity] = useState(false);
  const [visibilitySaving, setVisibilitySaving] = useState(false);
  const [avatarChanged, setAvatarChanged] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const data = unwrap<JobMe>(await api.get("/job/me"));
      setMe(data);
      setForm(formFrom(data));
      setAvatarChanged(false);
      setError(null);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cargar tu perfil de Klibix Job."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setWelcome(new URLSearchParams(window.location.search).get("welcome") === "1");
    load();
  }, [load]);

  const flash = (type: "success" | "error", text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const profile = me?.profile || null;
  const isFreelancer = profile?.role === "freelancer";
  const credentials = me?.credentials || [];
  const verifiedCredentials = credentials.filter((c) => c.status === "verified").length;
  const completeness = me?.completeness;

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === "freelancer" && !startCategory) {
      flash("error", "Elige la categoría en la que trabajas.");
      return;
    }
    setStarting(true);
    try {
      const res: any = await api.post("/job/start", {
        role,
        displayName: startName.trim() || undefined,
        category: role === "freelancer" ? startCategory : undefined,
        companyName: role === "client" ? startCompany.trim() || undefined : undefined,
      });
      const data = unwrap<JobMe>(res);
      setMe(data);
      setForm(formFrom(data));
      flash("success", "¡Listo! Completa tu perfil para empezar.");
    } catch (err: any) {
      flash("error", errorMessage(err, "No pudimos crear tu perfil."));
    } finally {
      setStarting(false);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!form.displayName.trim()) {
      flash("error", "Escribe tu nombre.");
      return;
    }
    setSavingProfile(true);
    try {
      const payload: any = {
        displayName: form.displayName,
        bio: form.bio,
        country: form.country,
        city: form.city,
      };
      if (avatarChanged) payload.avatarUrl = form.avatarUrl || null;
      if (isFreelancer) {
        payload.headline = form.headline;
        payload.category = form.category || null;
        payload.skills = splitList(form.skills, 15);
        payload.languages = splitList(form.languages, 8);
        payload.hourlyRate = form.hourlyRate === "" ? null : Number(form.hourlyRate);
        const missing = form.portfolio.find((i) => !i.mediaUrl);
        if (missing) {
          flash("error", "Cada proyecto necesita una imagen o un video subido a Klibix.");
          return;
        }
        payload.portfolio = form.portfolio.map((i) => ({
          title: i.title,
          mediaUrl: i.mediaUrl,
          mediaType: i.mediaType,
          description: i.description || null,
        }));
      } else {
        payload.companyName = form.companyName;
      }
      const res: any = await api.put("/job/profile", payload);
      const data = unwrap<JobMe>(res);
      setMe(data);
      setForm(formFrom(data));
      setAvatarChanged(false);
      flash("success", "Perfil guardado.");
    } catch (err: any) {
      flash("error", errorMessage(err, "No pudimos guardar tu perfil."));
    } finally {
      setSavingProfile(false);
    }
  };

  const uploadAvatar = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      flash("error", "La foto debe ser una imagen.");
      return;
    }
    setUploadingAvatar(true);
    try {
      const media = await uploadPortfolioFile(file);
      if (media.type !== "image") throw new Error("La foto debe ser una imagen.");
      setForm((f) => ({ ...f, avatarUrl: media.url }));
      setAvatarChanged(true);
      flash("success", "Foto actualizada. Guarda el perfil para aplicarla.");
    } catch (err: any) {
      flash("error", errorMessage(err, "No pudimos subir la foto."));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const uploadPortfolio = async (index: number, file: File) => {
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      flash("error", "Solo se permiten imágenes o videos.");
      return;
    }
    setUploadingPortfolio(index);
    try {
      const media = await uploadPortfolioFile(file);
      updatePortfolio(index, { mediaUrl: media.url, mediaType: media.type });
      flash("success", "Archivo subido. Guarda el perfil para publicarlo.");
    } catch (err: any) {
      flash("error", errorMessage(err, "No pudimos subir el archivo."));
    } finally {
      setUploadingPortfolio(null);
    }
  };

  const addPortfolio = () =>
    setForm((f) => ({ ...f, portfolio: [...f.portfolio, { title: "", mediaUrl: "", mediaType: "image", description: "" }] }));
  const updatePortfolio = (index: number, patch: Partial<JobPortfolioItem>) =>
    setForm((f) => ({ ...f, portfolio: f.portfolio.map((item, i) => (i === index ? { ...item, ...patch } : item)) }));
  const removePortfolio = (index: number) =>
    setForm((f) => ({ ...f, portfolio: f.portfolio.filter((_, i) => i !== index) }));

  const addCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cred.title.trim() || !cred.issuer.trim()) {
      flash("error", "Escribe el nombre de la certificación y quién la emitió.");
      return;
    }
    if (!credFile && !cred.credentialUrl.trim()) {
      flash("error", "Adjunta el certificado o un enlace para verificarlo.");
      return;
    }
    setSavingCredential(true);
    try {
      let fileId: string | null = null;
      if (credFile) fileId = await uploadFile(credFile, "credential");
      const res: any = await api.post("/job/credentials", {
        type: cred.type,
        title: cred.title,
        issuer: cred.issuer,
        issuedAt: cred.issuedAt || undefined,
        expiresAt: cred.expiresAt || undefined,
        credentialId: cred.credentialId || undefined,
        credentialUrl: cred.credentialUrl || undefined,
        fileId: fileId || undefined,
      });
      const data = unwrap<JobMe>(res);
      setMe(data);
      setCred({ type: "certification", title: "", issuer: "", issuedAt: "", expiresAt: "", credentialId: "", credentialUrl: "" });
      setCredFile(null);
      if (credFileRef.current) credFileRef.current.value = "";
      setShowCredentialForm(false);
      flash("success", "Certificación enviada. Klibix la revisará y te avisará por correo.");
    } catch (err: any) {
      flash("error", errorMessage(err, "No pudimos enviar la certificación."));
    } finally {
      setSavingCredential(false);
    }
  };

  const removeCredential = async (credential: JobCredential) => {
    if (!(await confirm(`¿Quitar la certificación "${credential.title}"?`))) return;
    try {
      const data = unwrap<JobMe>(await api.delete(`/job/credentials/${credential.id}`));
      setMe(data);
      flash("success", "Certificación eliminada.");
    } catch (err: any) {
      flash("error", errorMessage(err, "No pudimos eliminarla."));
    }
  };

  const submitIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!frontFile) {
      flash("error", "Sube la foto del frente del documento.");
      return;
    }
    if (identity.documentType !== "passport" && !backFile) {
      flash("error", "Sube la foto del reverso del documento.");
      return;
    }
    if (!selfieFile) {
      flash("error", "Sube una selfie sosteniendo el documento.");
      return;
    }
    setSavingIdentity(true);
    try {
      const [frontFileId, backFileId, selfieFileId] = await Promise.all([
        uploadFile(frontFile, "identity"),
        backFile ? uploadFile(backFile, "identity") : Promise.resolve(null),
        uploadFile(selfieFile, "identity"),
      ]);
      const res: any = await api.post("/job/identity", {
        ...identity,
        frontFileId,
        backFileId,
        selfieFileId,
      });
      const data = unwrap<JobMe>(res);
      setMe(data);
      setShowIdentityForm(false);
      setFrontFile(null);
      setBackFile(null);
      setSelfieFile(null);
      flash("success", "Identidad enviada. Te avisaremos por correo cuando la revisemos.");
    } catch (err: any) {
      flash("error", errorMessage(err, "No pudimos enviar tu identidad."));
    } finally {
      setSavingIdentity(false);
    }
  };

  const identityMeta = STATUS_META[profile?.identityStatus || "none"];
  const newestIdentity = me?.identity;

  const toggleVisibility = async () => {
    if (!profile) return;
    setVisibilitySaving(true);
    try {
      const res: any = await api.put("/job/profile/visibility", { isPublic: !profile.isPublic });
      const data = unwrap<{ isPublic: boolean; publicSlug: string | null }>(res);
      setMe((current) =>
        current?.profile
          ? { ...current, profile: { ...current.profile, isPublic: data.isPublic, publicSlug: data.publicSlug } }
          : current,
      );
      flash("success", data.isPublic ? "Tu perfil ya aparece en el directorio público." : "Tu perfil ya no aparece en el directorio.");
    } catch (err: any) {
      flash("error", errorMessage(err, "No pudimos cambiar la visibilidad de tu perfil."));
    } finally {
      setVisibilitySaving(false);
    }
  };

  const completenessNode = useMemo(() => {
    if (!completeness) return null;
    return (
      <section className={`${card} p-5`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[#303030]">Tu perfil</h2>
            <p className="text-[13px] text-[#616161]">{completeness.percent}% completo</p>
          </div>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#ebebeb]">
            <div className="h-full rounded-full" style={{ width: `${completeness.percent}%`, background: "var(--color-primary)" }} />
          </div>
        </div>
        <ul className="mt-4 space-y-2">
          {completeness.items.map((item) => (
            <li key={item.key} className="flex items-center gap-2 text-[13px]">
              <span className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border text-[10px] ${item.done ? "border-[#13804a] bg-[#13804a] text-white" : "border-dashed border-[#8a8a8a]"}`}>
                {item.done ? "✓" : ""}
              </span>
              <span className={item.done ? "text-[#8a8a8a] line-through" : "text-[#303030]"}>{item.label}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }, [completeness]);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1100px] animate-pulse p-4 sm:p-6">
        <div className="mb-6 h-8 w-64 rounded-lg bg-[#e3e3e3]" />
        <div className={`${card} h-48`} />
      </main>
    );
  }

  if (error && !me) {
    return (
      <main className="mx-auto w-full max-w-[1100px] p-4 sm:p-6">
        <div className={`${card} p-6 text-[13px] text-[#8e0b21]`}>{error}</div>
      </main>
    );
  }

  if (!me) return null;

  return (
    <main className="mx-auto w-full max-w-[1100px] p-4 sm:p-6">
      {notice && (
        <div className={`mb-4 rounded-xl px-4 py-3 text-[13px] ${notice.type === "error" ? "border border-red-200 bg-red-50 text-red-700" : "border border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
          {notice.text}
        </div>
      )}

      {welcome && (
        <div className={`${card} mb-4 flex flex-col gap-2 border-l-4 border-l-[var(--color-primary)] p-5 sm:flex-row sm:items-center sm:justify-between`}>
          <div>
            <h2 className="text-[15px] font-semibold text-[#303030]">¡Bienvenido a Klibix Job!</h2>
            <p className="text-[13px] text-[#616161]">Elige si vas a ofrecer tus servicios o a contratar talento. Después completa tu perfil.</p>
          </div>
          <Link href="/dashboard/job/verification" className="btn-secondary whitespace-nowrap">Ver mi verificación</Link>
        </div>
      )}

      {!profile ? (
        <section className={`${card} mx-auto max-w-[680px] p-6 sm:p-8`}>
          <h1 className="page-title">¿Qué vas a hacer en Klibix Job?</h1>
          <p className="page-subtitle">Elige una opción para crear tu perfil. Podrás completar los detalles después.</p>

          <form onSubmit={start} className="mt-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {(["freelancer", "client"] as JobRole[]).map((r) => {
                const on = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    aria-pressed={on}
                    className={`rounded-xl border p-4 text-left transition ${on ? "border-[#303030] bg-[#303030] text-white" : "border-[#d4d4d4] bg-white text-[#303030] hover:border-[#8a8a8a]"}`}
                  >
                    <span className="block text-[14px] font-semibold">{r === "freelancer" ? "Ofrecer mis servicios" : "Contratar talento"}</span>
                    <span className={`mt-1 block text-[12px] ${on ? "text-white/70" : "text-[#616161]"}`}>
                      {r === "freelancer" ? "Soy freelancer o profesional independiente" : "Busco a alguien para un proyecto"}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className={label} htmlFor="start-name">{role === "client" ? "Tu nombre" : "Nombre profesional"}</label>
              <input id="start-name" className="input-field" value={startName} onChange={(e) => setStartName(e.target.value)} placeholder={role === "client" ? "Ej. María Pérez" : "Ej. Juan Diseño"} maxLength={80} />
            </div>

            {role === "freelancer" ? (
              <div>
                <label className={label} htmlFor="start-category">¿En qué trabajas?</label>
                <select id="start-category" className="input-field" value={startCategory} onChange={(e) => setStartCategory(e.target.value)} required>
                  <option value="">Elige una categoría</option>
                  {JOB_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                </select>
              </div>
            ) : (
              <div>
                <label className={label} htmlFor="start-company">Empresa (opcional)</label>
                <input id="start-company" className="input-field" value={startCompany} onChange={(e) => setStartCompany(e.target.value)} placeholder="Nombre de tu empresa" maxLength={100} />
              </div>
            )}

            <button type="submit" disabled={starting} className="btn-primary w-full disabled:opacity-60">
              {starting ? "Creando perfil..." : "Crear mi perfil"}
            </button>
          </form>
        </section>
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="page-title">{profile.displayName}</h1>
              <p className="page-subtitle flex flex-wrap items-center gap-2">
                <span className="badge badge-info">{JOB_ROLE_LABELS[profile.role] || profile.role}</span>
                {isFreelancer && <span className="badge">{categoryLabel(profile.category)}</span>}
                <span className={`badge ${me.emailVerified ? "badge-success" : "badge-warning"}`}>
                  {me.emailVerified ? "Correo verificado" : "Correo sin verificar"}
                </span>
                <span className={`badge ${identityMeta.badge}`}>{identityMeta.label === "Sin enviar" ? "Identidad sin verificar" : `Identidad: ${identityMeta.label.toLowerCase()}`}</span>
                {verifiedCredentials > 0 && <span className="badge badge-success">{verifiedCredentials} {verifiedCredentials === 1 ? "certificación" : "certificaciones"}</span>}
              </p>
            </div>
            <Link href="/dashboard/job/verification" className="btn-secondary whitespace-nowrap">Verificación</Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              <section className={`${card} p-5`} id="perfil">
                <h2 className="text-[15px] font-semibold text-[#303030]">Perfil {isFreelancer ? "profesional" : "de cliente"}</h2>
                <p className="text-[13px] text-[#616161]">
                  Así te verán las personas en Klibix Job.
                  {isFreelancer && " Tu landing usa la plantilla oficial: solo editas la información, no los estilos."}
                </p>

                <form onSubmit={saveProfile} className="mt-4 space-y-4">
                  {isFreelancer && (
                    <div className="flex items-center gap-3 rounded-lg border border-[#e3e3e3] p-3">
                      {form.avatarUrl ? (
                        <img src={form.avatarUrl} alt="" className="h-14 w-14 rounded-xl object-cover" />
                      ) : (
                        <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#f4f1ec] text-[12px] font-semibold text-[#616161]">Foto</span>
                      )}
                      <div>
                        <p className="text-[13px] font-medium text-[#303030]">Foto de perfil</p>
                        <label className="mt-1 inline-flex cursor-pointer text-[13px] font-medium text-[#005bd3] hover:underline">
                          {uploadingAvatar ? "Subiendo..." : "Cambiar foto"}
                          <input type="file" accept="image/*" className="hidden" disabled={uploadingAvatar}
                            onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadAvatar(f); e.target.value = ""; }} />
                        </label>
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={label} htmlFor="displayName">Nombre</label>
                      <input id="displayName" className="input-field" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} maxLength={80} required />
                    </div>
                    {isFreelancer ? (
                      <div>
                        <label className={label} htmlFor="headline">Titular profesional</label>
                        <input id="headline" className="input-field" value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Ej. Diseñador web y de marca" maxLength={120} />
                      </div>
                    ) : (
                      <div>
                        <label className={label} htmlFor="companyName">Empresa</label>
                        <input id="companyName" className="input-field" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Nombre de tu empresa" maxLength={100} />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className={label} htmlFor="bio">{isFreelancer ? "Sobre ti" : "Qué necesitas"}</label>
                    <textarea id="bio" className="input-field" rows={5} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} maxLength={3000}
                      placeholder={isFreelancer ? "Cuenta qué haces, cómo trabajas y qué tipo de proyectos buscas." : "Describe tu negocio o el proyecto que quieres contratar."} />
                    <p className="mt-1 text-[12px] text-[#8a8a8a]">{form.bio.length}/3000</p>
                  </div>

                  {isFreelancer && (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={label} htmlFor="category">Categoría</label>
                          <select id="category" className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                            <option value="">Sin categoría</option>
                            {JOB_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={label} htmlFor="hourlyRate">Tarifa por hora (USD)</label>
                          <input id="hourlyRate" type="number" min={1} max={1000} step="0.01" className="input-field" value={form.hourlyRate} onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })} placeholder="Ej. 15" />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={label} htmlFor="skills">Habilidades</label>
                          <input id="skills" className="input-field" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Separadas por comas: React, Figma, SEO" />
                        </div>
                        <div>
                          <label className={label} htmlFor="languages">Idiomas</label>
                          <input id="languages" className="input-field" value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="Ej. Español, Inglés" />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={label} htmlFor="country">País</label>
                      <input id="country" className="input-field" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} maxLength={60} />
                    </div>
                    <div>
                      <label className={label} htmlFor="city">Ciudad</label>
                      <input id="city" className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} maxLength={80} />
                    </div>
                  </div>

                  {isFreelancer && (
                    <div>
                      <div className="flex items-center justify-between">
                        <span className={label}>Proyectos</span>
                        <button type="button" onClick={addPortfolio} className="text-[13px] font-medium text-[#005bd3] hover:underline">+ Agregar proyecto</button>
                      </div>
                      <p className="text-[12px] text-[#8a8a8a]">
                        Sube solo imágenes o videos de tus proyectos. No se permiten enlaces externos ni datos de contacto; los clientes te escriben por Klibix Job.
                      </p>
                      {form.portfolio.length === 0 ? (
                        <p className="mt-2 rounded-lg bg-[#faf8f4] p-3 text-[12px] text-[#616161]">Todavía no agregaste proyectos.</p>
                      ) : (
                        <div className="mt-2 space-y-3">
                          {form.portfolio.map((item, i) => (
                            <div key={i} className="rounded-lg border border-[#e3e3e3] p-3">
                              <div className="flex flex-col gap-3 sm:flex-row">
                                <div className="h-24 w-full shrink-0 overflow-hidden rounded-md bg-[#f4f1ec] sm:w-36">
                                  {item.mediaUrl ? (
                                    item.mediaType === "video" ? (
                                      <video src={item.mediaUrl} className="h-full w-full object-cover" muted playsInline />
                                    ) : (
                                      <img src={item.mediaUrl} alt="" className="h-full w-full object-cover" />
                                    )
                                  ) : (
                                    <span className="flex h-full w-full items-center justify-center text-[11px] text-[#8a8a8a]">Sin archivo</span>
                                  )}
                                </div>
                                <div className="flex-1 space-y-2">
                                  <input className="input-field" value={item.title} onChange={(e) => updatePortfolio(i, { title: e.target.value })} placeholder="Título del proyecto" maxLength={80} />
                                  <input className="input-field" value={item.description || ""} onChange={(e) => updatePortfolio(i, { description: e.target.value })} placeholder="Descripción breve (opcional)" maxLength={200} />
                                  <div className="flex flex-wrap items-center gap-2">
                                    <label className="cursor-pointer rounded-lg border border-[#d0d0d0] px-3 py-1.5 text-[12px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                                      {uploadingPortfolio === i ? "Subiendo..." : item.mediaUrl ? "Cambiar imagen o video" : "Subir imagen o video"}
                                      <input type="file" accept="image/*,video/mp4,video/webm" className="hidden" disabled={uploadingPortfolio === i}
                                        onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPortfolio(i, f); e.target.value = ""; }} />
                                    </label>
                                    <button type="button" onClick={() => removePortfolio(i)} className="rounded-lg px-3 py-1.5 text-[12px] text-[#c70a24] hover:bg-[#fff1f0]">Quitar</button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <button type="submit" disabled={savingProfile} className="btn-primary disabled:opacity-60">
                    {savingProfile ? "Guardando..." : "Guardar perfil"}
                  </button>
                </form>
              </section>

              {isFreelancer && (
                <section className={`${card} p-5`} id="certificaciones">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold text-[#303030]">Certificaciones</h2>
                      <p className="text-[13px] text-[#616161]">Klibix revisa cada certificación antes de mostrar la insignia.</p>
                    </div>
                    <button type="button" onClick={() => setShowCredentialForm((v) => !v)} className="btn-secondary whitespace-nowrap">
                      {showCredentialForm ? "Cancelar" : "+ Agregar"}
                    </button>
                  </div>

                  {credentials.length > 0 && (
                    <ul className="mt-4 divide-y divide-[#ebebeb]">
                      {credentials.map((c) => {
                        const st = STATUS_META[c.status] || STATUS_META.pending;
                        return (
                          <li key={c.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <p className="text-[13px] font-medium text-[#303030]">{c.title}</p>
                              <p className="text-[12px] text-[#616161]">{c.issuer} · {CREDENTIAL_TYPES[c.type] || c.type}</p>
                              {c.status === "rejected" && c.reviewNote && <p className="mt-1 text-[12px] text-[#8e0b21]">{c.reviewNote}</p>}
                              {c.credentialUrl && <a href={c.credentialUrl} target="_blank" rel="noreferrer" className="text-[12px] text-[#005bd3] hover:underline">Ver enlace de verificación</a>}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`badge ${st.badge}`}>{st.label}</span>
                              <button type="button" onClick={() => removeCredential(c)} className="text-[12px] text-[#c70a24] hover:underline">Quitar</button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {showCredentialForm && (
                    <form onSubmit={addCredential} className="mt-4 space-y-3 rounded-lg border border-[#e3e3e3] p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={label}>Tipo</label>
                          <select className="input-field" value={cred.type} onChange={(e) => setCred({ ...cred, type: e.target.value })}>
                            {Object.entries(CREDENTIAL_TYPES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={label}>Nombre</label>
                          <input className="input-field" value={cred.title} onChange={(e) => setCred({ ...cred, title: e.target.value })} maxLength={150} required />
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={label}>Quién la emitió</label>
                          <input className="input-field" value={cred.issuer} onChange={(e) => setCred({ ...cred, issuer: e.target.value })} maxLength={150} required />
                        </div>
                        <div>
                          <label className={label}>Código o ID (opcional)</label>
                          <input className="input-field" value={cred.credentialId} onChange={(e) => setCred({ ...cred, credentialId: e.target.value })} maxLength={100} />
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className={label}>Fecha de emisión</label>
                          <input type="date" className="input-field" value={cred.issuedAt} onChange={(e) => setCred({ ...cred, issuedAt: e.target.value })} />
                        </div>
                        <div>
                          <label className={label}>Vence (opcional)</label>
                          <input type="date" className="input-field" value={cred.expiresAt} onChange={(e) => setCred({ ...cred, expiresAt: e.target.value })} />
                        </div>
                      </div>
                      <div>
                        <label className={label}>Enlace de verificación (opcional)</label>
                        <input className="input-field" value={cred.credentialUrl} onChange={(e) => setCred({ ...cred, credentialUrl: e.target.value })} placeholder="https://..." maxLength={500} />
                      </div>
                      <div>
                        <label className={label}>Archivo (PDF o foto)</label>
                        <input ref={credFileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setCredFile(e.target.files?.[0] || null)} className="block w-full text-[13px] text-[#616161] file:mr-3 file:rounded-lg file:border-0 file:bg-[#f1f1f1] file:px-3 file:py-2 file:text-[13px] file:font-medium file:text-[#303030]" />
                      </div>
                      <button type="submit" disabled={savingCredential} className="btn-primary text-sm disabled:opacity-60">
                        {savingCredential ? "Enviando..." : "Enviar certificación"}
                      </button>
                    </form>
                  )}
                </section>
              )}

              <section className={`${card} p-5`} id="identidad">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#303030]">Verificación de identidad</h2>
                    <p className="text-[13px] text-[#616161]">Solo el equipo de Klibix puede ver tus documentos.</p>
                  </div>
                  <span className={`badge ${identityMeta.badge}`}>{identityMeta.label}</span>
                </div>

                {newestIdentity && (
                  <div className="mt-3 rounded-lg bg-[#f7f7f7] p-3 text-[13px] text-[#303030]">
                    <p><span className="font-medium">Documento:</span> {DOCUMENT_TYPES[newestIdentity.documentType] || newestIdentity.documentType} ·••{newestIdentity.documentLast4}</p>
                    <p><span className="font-medium">Nombre:</span> {newestIdentity.fullName}</p>
                    {newestIdentity.status === "rejected" && newestIdentity.reviewNote && (
                      <p className="mt-1 text-[#8e0b21]"><span className="font-medium">Motivo:</span> {newestIdentity.reviewNote}</p>
                    )}
                  </div>
                )}

                {profile.identityStatus === "pending" ? (
                  <p className="mt-3 text-[13px] text-[#616161]">Estamos revisando tus documentos. Te avisaremos por correo.</p>
                ) : profile.identityStatus === "verified" ? (
                  <p className="mt-3 text-[13px] text-[#0c5132]">Tu identidad está verificada. ✓</p>
                ) : (
                  <>
                    {!showIdentityForm && (
                      <button type="button" onClick={() => setShowIdentityForm(true)} className="btn-secondary mt-3">
                        {profile.identityStatus === "rejected" ? "Volver a enviar" : "Verificar mi identidad"}
                      </button>
                    )}
                    {showIdentityForm && (
                      <form onSubmit={submitIdentity} className="mt-4 space-y-3 rounded-lg border border-[#e3e3e3] p-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className={label}>Tipo de documento</label>
                            <select className="input-field" value={identity.documentType} onChange={(e) => setIdentity({ ...identity, documentType: e.target.value })}>
                              {Object.entries(DOCUMENT_TYPES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className={label}>Número de documento</label>
                            <input className="input-field" value={identity.documentNumber} onChange={(e) => setIdentity({ ...identity, documentNumber: e.target.value })} maxLength={20} required />
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className={label}>País que lo emitió</label>
                            <input className="input-field" value={identity.country} onChange={(e) => setIdentity({ ...identity, country: e.target.value })} maxLength={60} required />
                          </div>
                          <div>
                            <label className={label}>Fecha de nacimiento</label>
                            <input type="date" className="input-field" value={identity.birthDate} onChange={(e) => setIdentity({ ...identity, birthDate: e.target.value })} required />
                          </div>
                        </div>
                        <div>
                          <label className={label}>Nombre completo (como en el documento)</label>
                          <input className="input-field" value={identity.fullName} onChange={(e) => setIdentity({ ...identity, fullName: e.target.value })} maxLength={120} required />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div>
                            <label className={label}>Frente</label>
                            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFrontFile(e.target.files?.[0] || null)} className="block w-full text-[12px] text-[#616161]" />
                          </div>
                          <div>
                            <label className={label}>Reverso {identity.documentType === "passport" ? "(opcional)" : ""}</label>
                            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setBackFile(e.target.files?.[0] || null)} className="block w-full text-[12px] text-[#616161]" />
                          </div>
                          <div>
                            <label className={label}>Selfie con el documento</label>
                            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setSelfieFile(e.target.files?.[0] || null)} className="block w-full text-[12px] text-[#616161]" />
                          </div>
                        </div>
                        <p className="text-[12px] text-[#8a8a8a]">Las fotos se guardan en privado y se les quitan los datos de ubicación.</p>
                        <button type="submit" disabled={savingIdentity} className="btn-primary text-sm disabled:opacity-60">
                          {savingIdentity ? "Enviando..." : "Enviar identidad"}
                        </button>
                      </form>
                    )}
                  </>
                )}
              </section>
            </div>

            <div className="space-y-4">
              {completenessNode}
              <section className={`${card} p-5`}>
                <h2 className="text-[15px] font-semibold text-[#303030]">Insignias</h2>
                <ul className="mt-3 space-y-2.5 text-[13px]">
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-[#303030]">Correo verificado</span>
                    <span className={`badge ${me.emailVerified ? "badge-success" : "badge-warning"}`}>{me.emailVerified ? "Sí" : "Pendiente"}</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-[#303030]">Identidad verificada</span>
                    <span className={`badge ${identityMeta.badge}`}>{profile.identityStatus === "verified" ? "Sí" : identityMeta.label}</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-[#303030]">Certificaciones</span>
                    <span className={`badge ${verifiedCredentials > 0 ? "badge-success" : ""}`}>{verifiedCredentials} verificadas</span>
                  </li>
                </ul>
              </section>
              {profile.role === "freelancer" && (
                <section className={`${card} p-5`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold text-[#303030]">Perfil público</h2>
                      <p className="mt-1 text-[13px] text-[#616161]">Muéstralo en el directorio para que te encuentren.</p>
                    </div>
                    <span className={`badge ${profile.isPublic ? "badge-success" : ""}`}>{profile.isPublic ? "Visible" : "Oculto"}</span>
                  </div>
                  {profile.isPublic && profile.publicSlug ? (
                    <>
                      <a href={`/job/f/${profile.publicSlug}`} target="_blank" rel="noreferrer" className="mt-3 block truncate text-[13px] font-medium text-[#005bd3] hover:underline">
                        /job/f/{profile.publicSlug}
                      </a>
                      <button type="button" onClick={toggleVisibility} disabled={visibilitySaving} className="btn-secondary mt-3 w-full text-sm disabled:opacity-60">
                        {visibilitySaving ? "Guardando..." : "Ocultar mi perfil"}
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={toggleVisibility} disabled={visibilitySaving} className="btn-primary mt-3 w-full text-sm disabled:opacity-60">
                      {visibilitySaving ? "Publicando..." : "Publicar mi perfil"}
                    </button>
                  )}
                </section>
              )}
              <section className={`${card} p-5`}>
                <h2 className="text-[15px] font-semibold text-[#303030]">Mercado</h2>
                <div className="mt-3 space-y-2">
                  {profile.role === "client" ? (
                    <>
                      <Link href="/dashboard/job/projects" className="flex items-center justify-between rounded-lg border border-[#e3e3e3] px-3 py-2.5 text-[13px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                        Mis proyectos <span aria-hidden>→</span>
                      </Link>
                      <a href="/job/freelancers" target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg border border-[#e3e3e3] px-3 py-2.5 text-[13px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                        Directorio de freelancers <span aria-hidden>↗</span>
                      </a>
                    </>
                  ) : (
                    <>
                      <Link href="/dashboard/job/projects" className="flex items-center justify-between rounded-lg border border-[#e3e3e3] px-3 py-2.5 text-[13px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                        Buscar proyectos <span aria-hidden>→</span>
                      </Link>
                      <Link href="/dashboard/job/proposals" className="flex items-center justify-between rounded-lg border border-[#e3e3e3] px-3 py-2.5 text-[13px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                        Mis propuestas <span aria-hidden>→</span>
                      </Link>
                      <Link href="/dashboard/job/projects?saved=1" className="flex items-center justify-between rounded-lg border border-[#e3e3e3] px-3 py-2.5 text-[13px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                        Proyectos guardados <span aria-hidden>→</span>
                      </Link>
                    </>
                  )}
                  <Link href="/dashboard/job/messages" className="flex items-center justify-between rounded-lg border border-[#e3e3e3] px-3 py-2.5 text-[13px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                    Mensajes <span aria-hidden>→</span>
                  </Link>
                  <Link href="/dashboard/job/contracts" className="flex items-center justify-between rounded-lg border border-[#e3e3e3] px-3 py-2.5 text-[13px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                    Contratos <span aria-hidden>→</span>
                  </Link>
                  {profile.role === "freelancer" && (
                    <Link href="/dashboard/job/wallet" className="flex items-center justify-between rounded-lg border border-[#e3e3e3] px-3 py-2.5 text-[13px] font-medium text-[#303030] hover:bg-[#f7f7f7]">
                      Mi saldo <span aria-hidden>→</span>
                    </Link>
                  )}
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
