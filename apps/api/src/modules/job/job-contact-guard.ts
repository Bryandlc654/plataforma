import { BadRequestException } from "@nestjs/common";

/**
 * Antes de que exista un contrato activo, los mensajes no pueden compartir datos
 * de contacto: así la negociación y el acuerdo quedan dentro de Klibix Job.
 */
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const URL_RE = /(?:https?:\/\/|www\.)[^\s]+/i;
const HANDLE_RE = /(?:^|\s)@[a-z0-9._]{3,}/i;
const KEYWORDS_RE = /\b(?:(?:mi|tu|el|la)\s+(?:whats\s?app|telegram|instagram|facebook|tiktok|correo(?:\s+electr[oó]nico)?|e-?mail|tel[eé]fono|celular|n[uú]mero)|escr[ií]beme|cont[aá]ctame|ll[aá]mame|agr[eé]game)\b/i;
// Teléfonos: 7+ dígitos seguidos o formatos con separadores.
const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){1,4}\d{3,4}/;
const PRICE_LIKE_RE = /^\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?$/;

export type ContactDataType = "correo" | "enlace" | "red social" | "teléfono" | "contacto";

export function findContactData(text: string): ContactDataType | null {
  const value = String(text || "");
  if (EMAIL_RE.test(value)) return "correo";
  if (URL_RE.test(value)) return "enlace";
  if (HANDLE_RE.test(value)) return "red social";
  const phone = value.match(PHONE_RE);
  if (phone && !PRICE_LIKE_RE.test(phone[0].trim())) return "teléfono";
  if (KEYWORDS_RE.test(value)) return "contacto";
  return null;
}

export function assertNoContactData(text: string): void {
  const found = findContactData(text);
  if (!found) return;
  throw new BadRequestException(
    `Antes de que el contrato esté activo no puedes compartir ${found === "correo" ? "un correo" : found === "enlace" ? "enlaces" : found === "red social" ? "usuarios de redes sociales" : found === "teléfono" ? "un número de teléfono" : "datos de contacto"}. ` +
      "Deja la conversación y el acuerdo dentro de Klibix Job.",
  );
}
