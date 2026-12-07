/**
 * Datos de la empresa que aparecen en Términos y Privacidad.
 *
 * ⚠️ Antes del lanzamiento: reemplaza los valores entre corchetes por los datos reales
 * del titular de Klibix y haz revisar ambos textos por un abogado.
 * Mientras quede un valor entre corchetes, las páginas muestran un aviso de borrador.
 */
export const LEGAL = {
  /** Nombre comercial. */
  brand: "Klibix",
  /** Razón social o nombre de la persona natural titular del servicio. */
  company: "[RAZÓN SOCIAL]",
  /** RUC del titular. */
  taxId: "[RUC]",
  /** Dirección del domicilio legal. */
  address: "[DIRECCIÓN], Ecuador",
  /** Ciudad cuyos jueces resuelven las controversias. */
  city: "[CIUDAD]",
  /** Correo para temas legales, privacidad y derechos sobre datos personales. */
  email: "[CORREO DE CONTACTO]",
  /** Fecha de la última actualización de los textos. */
  updatedAt: "6 de diciembre de 2026",
  /** Días de prueba gratis (igual que en la landing). */
  trialDays: 3,
} as const;

export const LEGAL_IS_DRAFT = Object.values(LEGAL).some((v) => typeof v === "string" && /\[[^\]]+\]/.test(v));
