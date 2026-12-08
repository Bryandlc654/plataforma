import { BadRequestException } from "@nestjs/common";
import { isJobCategory, JobRole } from "./job-categories";

const LIMITS = { skills: 15, languages: 8, portfolio: 8 };

function text(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return null;
  const s = String(value).replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
}

/** La landing del freelancer no permite enlaces ni datos de contacto: todo pasa por Klibix. */
const CONTACT_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /(?:https?:\/\/|www\.)\S+/i, label: "enlaces" },
  { re: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, label: "correos" },
  { re: /\b\d{9,15}\b/, label: "teléfonos" },
  { re: /\+\d{1,3}[\s.-]?(?:\(\d{1,4}\)[\s.-]?)?(?:\d{2,4}[\s.-]){1,3}\d{2,4}/, label: "teléfonos" },
  { re: /\b\d{3,4}[\s.-]\d{3,4}[\s.-]\d{2,4}\b/, label: "teléfonos" },
  { re: /(?:^|\s)@[a-z0-9_.]{3,}/i, label: "usuarios o redes sociales" },
  { re: /\b(?:whats?app|telegram|signal|wa\.me|t\.me)\b/i, label: "datos de contacto" },
];

export function assertJobPublicText(value: unknown, field: string): void {
  const s = typeof value === "string" ? value : "";
  if (!s) return;
  for (const pattern of CONTACT_PATTERNS) {
    if (pattern.re.test(s)) {
      throw new BadRequestException(
        `${field}: no incluyas ${pattern.label} ni datos de contacto. Las personas te contactan por Klibix Job.`,
      );
    }
  }
}

/** URL http(s) o ruta interna de archivos subidos a la plataforma. */
function mediaUrl(value: unknown, max = 500): string | null {
  const s = text(value, max);
  if (!s) return null;
  if (/^\/uploads\/[a-z0-9/_\-.]+$/i.test(s)) return s;
  return safeUrl(s, max);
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
    assertJobPublicText(name, "Nombre");
    data.displayName = name;
  }
  if (has("bio")) {
    const bio = longText(body.bio, 3000);
    assertJobPublicText(bio, "Sobre ti");
    data.bio = bio;
  }
  if (has("country")) {
    const country = text(body.country, 60);
    assertJobPublicText(country, "País");
    data.country = country;
  }
  if (has("city")) {
    const city = text(body.city, 80);
    assertJobPublicText(city, "Ciudad");
    data.city = city;
  }
  if (has("avatarUrl")) data.avatarUrl = body.avatarUrl ? mediaUrl(body.avatarUrl, 190) : null;

  if (role === "freelancer") {
    if (has("headline")) {
      const headline = text(body.headline, 120);
      assertJobPublicText(headline, "Titular profesional");
      data.headline = headline;
    }
    if (has("category")) {
      if (body.category && !isJobCategory(body.category)) throw new BadRequestException("Elige una categoría de la lista");
      data.category = body.category || null;
    }
    if (has("skills")) {
      const skills = list(body.skills, LIMITS.skills, 40);
      skills.forEach((s) => assertJobPublicText(s, "Habilidad"));
      data.skills = skills;
    }
    if (has("languages")) {
      const languages = list(body.languages, LIMITS.languages, 30);
      languages.forEach((s) => assertJobPublicText(s, "Idioma"));
      data.languages = languages;
    }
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
      const out: Array<{ title: string; mediaUrl: string; mediaType: "image" | "video"; description: string | null }> = [];
      for (const item of items.slice(0, LIMITS.portfolio)) {
        const title = text(item?.title, 80);
        const url = mediaUrl(item?.mediaUrl);
        const type = item?.mediaType === "video" ? "video" : item?.mediaType === "image" ? "image" : null;
        const description = text(item?.description, 200);
        if (!title && !url) continue;
        if (item?.url) {
          throw new BadRequestException("El portafolio usa imágenes o videos subidos a Klibix; no se permiten enlaces externos.");
        }
        if (!title) throw new BadRequestException("Cada proyecto del portafolio necesita un título");
        if (!url || !type) throw new BadRequestException(`Sube una imagen o un video para "${title}"`);
        assertJobPublicText(title, "Título del proyecto");
        assertJobPublicText(description, "Descripción del proyecto");
        out.push({ title, mediaUrl: url, mediaType: type, description });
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
