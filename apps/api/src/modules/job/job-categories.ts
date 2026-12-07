/**
 * Categorías de Klibix Job. El slug se guarda en JobProfile.category.
 * Copia en apps/web/src/lib/job.ts (la web no depende de este paquete): mantenerlas iguales.
 */
export const JOB_CATEGORIES = [
  { slug: "desarrollo", label: "Desarrollo web y software" },
  { slug: "diseno", label: "Diseño gráfico y UX/UI" },
  { slug: "marketing", label: "Marketing digital y redes sociales" },
  { slug: "redaccion", label: "Redacción y traducción" },
  { slug: "video", label: "Video, animación y fotografía" },
  { slug: "audio", label: "Música y audio" },
  { slug: "datos", label: "Datos e inteligencia artificial" },
  { slug: "finanzas", label: "Contabilidad y finanzas" },
  { slug: "legal", label: "Asesoría legal" },
  { slug: "ingenieria", label: "Arquitectura e ingeniería" },
  { slug: "administrativo", label: "Asistencia virtual y administración" },
  { slug: "ventas", label: "Ventas y atención al cliente" },
  { slug: "educacion", label: "Clases y capacitación" },
  { slug: "oficios", label: "Oficios y servicios técnicos" },
] as const;

export type JobCategory = (typeof JOB_CATEGORIES)[number]["slug"];

export function isJobCategory(value: unknown): value is JobCategory {
  return typeof value === "string" && JOB_CATEGORIES.some((c) => c.slug === value);
}

export const JOB_ROLES = ["freelancer", "client"] as const;
export type JobRole = (typeof JOB_ROLES)[number];

export const DOCUMENT_TYPES: Record<string, string> = {
  dni: "Documento nacional de identidad",
  passport: "Pasaporte",
  foreign_id: "Carné de extranjería",
  driver_license: "Licencia de conducir",
};

export const CREDENTIAL_TYPES: Record<string, string> = {
  certification: "Certificación",
  degree: "Título universitario o técnico",
  license: "Licencia o colegiatura",
  course: "Curso",
};
