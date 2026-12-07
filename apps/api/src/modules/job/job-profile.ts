import { BadRequestException } from "@nestjs/common";
import { isJobCategory, JobRole } from "./job-categories";

const LIMITS = { skills: 15, languages: 8, portfolio: 8 };

function text(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return null;
  const s = String(value).replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
}

function longText(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return null;
  const s = String(value).replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return s ? s.slice(0, max) : null;
}

function list(value: unknown, maxItems: number, maxLen: number): string[] {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const s = text(item, maxLen);
    if (!s || seen.has(s.toLowerCase())) continue;
    seen.add(s.toLowerCase());
    out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

/** URL http(s) válida o null. Rechaza javascript:, data:, etc. */
export function safeUrl(value: unknown, max = 500): string | null {
  const s = text(value, max);
  if (!s) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * Normaliza los datos del perfil que envía el panel. Solo devuelve los campos presentes en
 * `body`, para que un guardado parcial no borre lo demás.
 */
export function normalizeJobProfile(body: any, role: JobRole): Record<string, any> {
  const data: Record<string, any> = {};
  const has = (k: string) => body && Object.prototype.hasOwnProperty.call(body, k);

  if (has("displayName")) {
    const name = text(body.displayName, 80);
    if (!name) throw new BadRequestException("Escribe tu nombre");
    data.displayName = name;
  }
  if (has("bio")) data.bio = longText(body.bio, 3000);
  if (has("country")) data.country = text(body.country, 60);
  if (has("city")) data.city = text(body.city, 80);
  if (has("avatarUrl")) data.avatarUrl = body.avatarUrl ? safeUrl(body.avatarUrl, 190) : null;

  if (role === "freelancer") {
    if (has("headline")) data.headline = text(body.headline, 120);
    if (has("category")) {
      if (body.category && !isJobCategory(body.category)) throw new BadRequestException("Elige una categoría de la lista");
      data.category = body.category || null;
    }
    if (has("skills")) data.skills = list(body.skills, LIMITS.skills, 40);
    if (has("languages")) data.languages = list(body.languages, LIMITS.languages, 30);
    if (has("hourlyRate")) {
      const raw = body.hourlyRate;
      if (raw === "" || raw === null || raw === undefined) data.hourlyRate = null;
      else {
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 1 || n > 1000) throw new BadRequestException("La tarifa por hora debe estar entre 1 y 1000");
        data.hourlyRate = Math.round(n * 100) / 100;
      }
    }
    if (has("portfolio")) {
      const items = Array.isArray(body.portfolio) ? body.portfolio : [];
      const out: Array<{ title: string; url: string; description: string | null }> = [];
      for (const item of items.slice(0, LIMITS.portfolio)) {
        const title = text(item?.title, 80);
        const url = safeUrl(item?.url);
        if (!title && !item?.url) continue;
        if (!title) throw new BadRequestException("Cada trabajo del portafolio necesita un título");
        if (!url) throw new BadRequestException(`El enlace de "${title}" no es válido`);
        out.push({ title, url, description: text(item?.description, 200) });
      }
      data.portfolio = out;
    }
  } else {
    if (has("companyName")) data.companyName = text(body.companyName, 100);
  }
  return data;
}

export interface CompletenessItem { key: string; label: string; done: boolean }

/** Qué le falta al perfil para estar completo (se muestra como lista en el panel). */
export function profileCompleteness(p: any, extra: { emailVerified: boolean; verifiedCredentials: number }): {
  percent: number;
  items: CompletenessItem[];
} {
  const arr = (v: any) => (Array.isArray(v) ? v : []);
  const items: CompletenessItem[] =
    p.role === "freelancer"
      ? [
          { key: "email", label: "Correo verificado", done: extra.emailVerified },
          { key: "headline", label: "Titular profesional", done: !!p.headline },
          { key: "category", label: "Categoría", done: !!p.category },
          { key: "skills", label: "Al menos 3 habilidades", done: arr(p.skills).length >= 3 },
          { key: "bio", label: "Descripción de al menos 100 caracteres", done: (p.bio || "").length >= 100 },
          { key: "rate", label: "Tarifa por hora", done: p.hourlyRate !== null && p.hourlyRate !== undefined },
          { key: "location", label: "País", done: !!p.country },
          { key: "portfolio", label: "Un trabajo en el portafolio", done: arr(p.portfolio).length > 0 },
          { key: "identity", label: "Identidad verificada", done: p.identityStatus === "verified" },
          { key: "credentials", label: "Una certificación verificada", done: extra.verifiedCredentials > 0 },
        ]
      : [
          { key: "email", label: "Correo verificado", done: extra.emailVerified },
          { key: "name", label: "Nombre", done: !!p.displayName },
          { key: "bio", label: "Descripción de tu negocio o de lo que necesitas", done: (p.bio || "").length >= 30 },
          { key: "location", label: "País", done: !!p.country },
          { key: "identity", label: "Identidad verificada", done: p.identityStatus === "verified" },
        ];
  const done = items.filter((i) => i.done).length;
  return { percent: Math.round((done / items.length) * 100), items };
}

/** Muestra solo los últimos 4 caracteres de un número de documento. */
export function last4(documentNumber: string): string {
  const clean = documentNumber.replace(/[^0-9a-z]/gi, "");
  return clean.slice(-4);
}

/** Slug para la URL pública del freelancer (/job/f/:slug). */
export function slugify(value: unknown, max = 60): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}
