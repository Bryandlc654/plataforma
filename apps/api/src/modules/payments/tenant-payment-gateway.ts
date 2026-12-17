import { decryptSecret, encryptSecret } from "../../common/payments/secrets-cipher";

/**
 * Pasarelas de pago de la tienda/menú de un owner. Vive en tenant.settings.paymentGateway.
 * El secret de PayPal y el token de Payphone se guardan cifrados (ver secrets-cipher).
 */

export type TenantPaymentMethod = "cod" | "transfer" | "paypal" | "payphone";

export interface TenantPaypalProvider {
  enabled: boolean;
  mode: "sandbox" | "live";
  clientId: string;
  secret: string;
}

export interface TenantPayphoneProvider {
  enabled: boolean;
  mode: "sandbox" | "live";
  token: string;
  storeId: string;
}

export interface TenantPaymentGateway {
  defaultMethod: TenantPaymentMethod;
  /** Pago contra entrega: activo salvo que el owner lo apague. */
  cod: { enabled: boolean };
  /** Transferencia bancaria: la tienda escribe su cuenta y confirma el pago a mano. */
  transfer: { enabled: boolean; instructions: string };
  providers: { paypal: TenantPaypalProvider; payphone: TenantPayphoneProvider };
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const mode = (v: unknown): "sandbox" | "live" => (v === "live" ? "live" : "sandbox");
const method = (v: unknown): TenantPaymentMethod => (v === "paypal" || v === "payphone" || v === "transfer" ? v : "cod");

/** Lee la configuración con credenciales DESCIFRADAS. Solo para uso del backend. */
export function readTenantPaymentGateway(settings: any): TenantPaymentGateway {
  const pgw = (settings && typeof settings === "object" ? settings.paymentGateway : null) || {};
  const pp = pgw.providers?.paypal || {};
  const ph = pgw.providers?.payphone || {};
  return {
    defaultMethod: method(pgw.defaultMethod),
    cod: { enabled: pgw.cod?.enabled !== false },
    transfer: { enabled: pgw.transfer?.enabled === true, instructions: str(pgw.transfer?.instructions).slice(0, 1000) },
    providers: {
      paypal: { enabled: pp.enabled === true, mode: mode(pp.mode), clientId: str(pp.clientId), secret: decryptSecret(pp.secret) },
      payphone: { enabled: ph.enabled === true, mode: mode(ph.mode), token: decryptSecret(ph.token), storeId: str(ph.storeId) },
    },
  };
}

/** Listo para cobrar: activo y con todas sus credenciales. */
export function paypalReady(p: TenantPaypalProvider): boolean {
  return p.enabled && !!p.clientId && !!p.secret;
}
export function payphoneReady(p: TenantPayphoneProvider): boolean {
  return p.enabled && !!p.token && !!p.storeId;
}

export function transferReady(t: TenantPaymentGateway["transfer"]): boolean {
  return t.enabled && !!t.instructions;
}

/** Forma persistida (credenciales cifradas). */
export function serializeTenantPaymentGateway(gw: TenantPaymentGateway) {
  return {
    defaultMethod: gw.defaultMethod,
    cod: { enabled: gw.cod.enabled },
    transfer: gw.transfer,
    providers: {
      paypal: { ...gw.providers.paypal, secret: encryptSecret(gw.providers.paypal.secret) },
      payphone: { ...gw.providers.payphone, token: encryptSecret(gw.providers.payphone.token) },
    },
  };
}

/**
 * Quita las pasarelas de un objeto settings antes de devolverlo por la API.
 * La configuración de pagos solo se lee y escribe por /payments/config (solo owner).
 */
export function withoutPaymentSecrets<T>(settings: T): T {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) return settings;
  if (!("paymentGateway" in (settings as any))) return settings;
  const { paymentGateway: _omit, ...rest } = settings as any;
  return rest as T;
}

/**
 * ¿El checkout ofrece contra entrega? Si el owner lo apagó pero ningún otro método puede
 * cobrar (p. ej. no acepta la moneda de la tienda), se ofrece igual: la tienda nunca queda sin pago.
 */
export function codOffered(gw: TenantPaymentGateway, otherAvailable: boolean): boolean {
  return gw.cod.enabled || !otherAvailable;
}
