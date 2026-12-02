import * as crypto from "crypto";
import { Logger } from "@nestjs/common";

/**
 * Cifrado en reposo de credenciales de pasarelas (secret de PayPal, token de Payphone).
 *
 * Formato: `enc:v1:<iv>:<tag>:<ciphertext>` (base64, AES-256-GCM).
 *
 * Llave: SECRETS_ENCRYPTION_KEY. Si no está definida se deriva de JWT_SECRET para que
 * nunca se guarden en texto plano. Al descifrar se prueban ambas llaves, así que se puede
 * pasar a una SECRETS_ENCRYPTION_KEY dedicada sin perder lo ya guardado (se recifra con la
 * nueva al volver a guardar). Si se rota JWT_SECRET sin tener SECRETS_ENCRYPTION_KEY, los
 * valores ya guardados no se pueden leer y hay que volver a ingresarlos.
 *
 * Los valores antiguos en texto plano siguen funcionando (se leen tal cual).
 */

const PREFIX = "enc:v1:";
const logger = new Logger("SecretsCipher");

function derive(material: string, label: string): Buffer {
  return Buffer.from(crypto.hkdfSync("sha256", Buffer.from(material, "utf8"), Buffer.alloc(0), Buffer.from(label, "utf8"), 32));
}

function encryptionKeys(): Buffer[] {
  const keys: Buffer[] = [];
  const dedicated = (process.env.SECRETS_ENCRYPTION_KEY || "").trim();
  const jwt = (process.env.JWT_SECRET || "").trim();
  if (dedicated) keys.push(derive(dedicated, "jeaz-payment-secrets:v1"));
  if (jwt) keys.push(derive(jwt, "jeaz-payment-secrets:jwt:v1"));
  return keys;
}

export function isEncryptedSecret(value: unknown): boolean {
  return typeof value === "string" && value.startsWith(PREFIX);
}

/** Cifra un secreto. Vacío → vacío. Ya cifrado → se deja igual. */
export function encryptSecret(plain: unknown): string {
  const value = typeof plain === "string" ? plain.trim() : "";
  if (!value) return "";
  if (isEncryptedSecret(value)) return value;
  const [key] = encryptionKeys();
  if (!key) {
    throw new Error("No hay llave para cifrar credenciales: define SECRETS_ENCRYPTION_KEY (o JWT_SECRET).");
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`;
}

/** Descifra un secreto. Texto plano antiguo → se devuelve tal cual. Si no se puede leer → "". */
export function decryptSecret(stored: unknown): string {
  if (typeof stored !== "string" || !stored) return "";
  if (!isEncryptedSecret(stored)) return stored.trim();
  const parts = stored.slice(PREFIX.length).split(":");
  if (parts.length !== 3) {
    logger.error("Credencial cifrada con formato inválido");
    return "";
  }
  const [ivB64, tagB64, dataB64] = parts;
  for (const key of encryptionKeys()) {
    try {
      const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64"));
      decipher.setAuthTag(Buffer.from(tagB64, "base64"));
      return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
    } catch {
      // se prueba la siguiente llave
    }
  }
  logger.error("No se pudo descifrar una credencial de pago (¿cambió SECRETS_ENCRYPTION_KEY / JWT_SECRET?). Hay que volver a ingresarla.");
  return "";
}
