import { BadRequestException } from "@nestjs/common";

/**
 * Envíos de la tienda (Klibix Shop). Se guardan en `tenant.settings.shipping`.
 *
 *  - delivery: envío a domicilio. Con zonas, el cliente elige una y paga su tarifa;
 *    sin zonas, paga la tarifa fija. `freeFrom` deja el envío gratis desde ese monto.
 *  - pickup: retiro en tienda, sin costo.
 *
 * El costo siempre se calcula aquí, en el servidor: lo que mande el navegador no cuenta.
 */
export type Fulfillment = "delivery" | "pickup";

export interface ShippingZone {
  id: string;
  name: string;
  fee: number;
}

export interface ShippingSettings {
  delivery: { enabled: boolean; fee: number; freeFrom: number | null; zones: ShippingZone[] };
  pickup: { enabled: boolean; address: string; instructions: string };
}

/** Sin configurar, la tienda funciona como antes: envío a domicilio sin costo. */
export const DEFAULT_SHIPPING: ShippingSettings = {
  delivery: { enabled: true, fee: 0, freeFrom: null, zones: [] },
  pickup: { enabled: false, address: "", instructions: "" },
};

export const MAX_SHIPPING_ZONES = 30;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const money = (v: unknown): number => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(Math.min(n, 1_000_000) * 100) / 100;
};
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Lee la configuración guardada; cualquier dato roto cae en los valores por defecto. */
export function readShippingSettings(settings: unknown): ShippingSettings {
  const raw = ((settings as any)?.shipping || {}) as any;
  const d = raw.delivery || {};
  const p = raw.pickup || {};
  const zones: ShippingZone[] = (Array.isArray(d.zones) ? d.zones : [])
    .slice(0, MAX_SHIPPING_ZONES)
    .map((z: any, i: number) => ({ id: str(z?.id, 40) || `z${i + 1}`, name: str(z?.name, 80), fee: money(z?.fee) }))
    .filter((z: ShippingZone) => z.name);
  const freeFrom = d.freeFrom === null || d.freeFrom === undefined || d.freeFrom === "" ? null : money(d.freeFrom);
  return {
    delivery: {
      enabled: d.enabled === undefined ? DEFAULT_SHIPPING.delivery.enabled : d.enabled === true,
      fee: money(d.fee),
      freeFrom: freeFrom && freeFrom > 0 ? freeFrom : null,
      zones,
    },
    pickup: {
      enabled: p.enabled === true,
      address: str(p.address, 300),
      instructions: str(p.instructions, 300),
    },
  };
}

/** Valida lo que manda el panel. Al menos una forma de entrega debe quedar activa. */
export function parseShippingInput(dto: any): ShippingSettings {
  const zonesIn = Array.isArray(dto?.delivery?.zones) ? dto.delivery.zones : [];
  if (zonesIn.length > MAX_SHIPPING_ZONES) throw new BadRequestException(`Máximo ${MAX_SHIPPING_ZONES} zonas de envío`);
  const usedIds = new Set<string>();
  const zones = zonesIn.map((z: any, i: number) => {
    let id = str(z?.id, 40).replace(/[^a-zA-Z0-9_-]/g, "") || `z${i + 1}`;
    while (usedIds.has(id)) id = `${id}-${i + 1}`;
    usedIds.add(id);
    return { id, name: str(z?.name, 80), fee: z?.fee };
  });
  if (zones.some((z: any) => !z.name)) throw new BadRequestException("Cada zona de envío necesita un nombre");

  const next = readShippingSettings({
    shipping: {
      delivery: { enabled: dto?.delivery?.enabled === true, fee: dto?.delivery?.fee, freeFrom: dto?.delivery?.freeFrom, zones },
      pickup: { enabled: dto?.pickup?.enabled === true, address: dto?.pickup?.address, instructions: dto?.pickup?.instructions },
    },
  });
  if (!next.delivery.enabled && !next.pickup.enabled) {
    throw new BadRequestException("Activa al menos una forma de entrega: envío a domicilio o retiro en tienda");
  }
  if (next.pickup.enabled && !next.pickup.address) {
    throw new BadRequestException("Indica la dirección donde tus clientes retiran sus pedidos");
  }
  return next;
}

export interface ShippingRequest {
  fulfillment?: unknown;
  shippingZoneId?: unknown;
  address?: unknown;
  city?: unknown;
  addressReference?: unknown;
}

export interface ShippingQuote {
  fulfillment: Fulfillment;
  fee: number;
  /** Texto que se guarda en el pedido: dirección completa, o el punto de retiro. */
  deliveryAddress: string | null;
  zoneName: string | null;
}

/**
 * Calcula la entrega de un pedido. `amount` es el subtotal ya con el descuento del cupón,
 * que es lo que decide si el envío sale gratis.
 */
export function quoteShipping(cfg: ShippingSettings, req: ShippingRequest, amount: number): ShippingQuote {
  const wanted = req.fulfillment === "pickup" ? "pickup" : req.fulfillment === "delivery" ? "delivery" : null;
  // Si el navegador no dice nada (checkouts viejos), se usa la forma que esté activa.
  const fulfillment: Fulfillment = wanted || (cfg.delivery.enabled ? "delivery" : "pickup");

  if (fulfillment === "pickup") {
    if (!cfg.pickup.enabled) throw new BadRequestException("Esta tienda no tiene retiro en tienda");
    return { fulfillment, fee: 0, deliveryAddress: cfg.pickup.address ? `Retiro en tienda: ${cfg.pickup.address}` : "Retiro en tienda", zoneName: null };
  }

  if (!cfg.delivery.enabled) throw new BadRequestException("Esta tienda no hace envíos a domicilio");
  const address = str(req.address, 300);
  if (!address) throw new BadRequestException("Indica la dirección de entrega");
  const city = str(req.city, 80);
  const reference = str(req.addressReference, 200);

  let fee = cfg.delivery.fee;
  let zoneName: string | null = null;
  if (cfg.delivery.zones.length) {
    const zone = cfg.delivery.zones.find((z) => z.id === str(req.shippingZoneId, 40));
    if (!zone) throw new BadRequestException("Elige la zona de envío");
    fee = zone.fee;
    zoneName = zone.name;
  }
  if (cfg.delivery.freeFrom !== null && amount >= cfg.delivery.freeFrom) fee = 0;

  const parts = [address, city, zoneName && zoneName !== city ? zoneName : ""].filter(Boolean).join(", ");
  return {
    fulfillment,
    fee: round2(fee),
    deliveryAddress: reference ? `${parts}\nReferencia: ${reference}` : parts,
    zoneName,
  };
}

/** Lo que ve el checkout público: sin nada interno. */
export function publicShipping(cfg: ShippingSettings) {
  return {
    delivery: cfg.delivery.enabled
      ? { enabled: true, fee: cfg.delivery.fee, freeFrom: cfg.delivery.freeFrom, zones: cfg.delivery.zones }
      : { enabled: false, fee: 0, freeFrom: null, zones: [] },
    pickup: cfg.pickup.enabled
      ? { enabled: true, address: cfg.pickup.address, instructions: cfg.pickup.instructions }
      : { enabled: false, address: "", instructions: "" },
  };
}

/** Monedas que se pueden elegir en Configuración. */
export const STORE_CURRENCIES = ["USD", "EUR", "MXN", "COP"] as const;

/** Moneda de la tienda: la de Configuración del negocio (USD si no hay o no es válida). */
export function storeCurrency(settings: unknown): string {
  const c = String((settings as any)?.currency || "").toUpperCase();
  return (STORE_CURRENCIES as readonly string[]).includes(c) ? c : "USD";
}

/** Símbolo corto para mostrar precios ("$", "€"). */
export function currencySymbol(currency: string): string {
  return currency === "EUR" ? "€" : "$";
}

/** PayPal no cobra en pesos colombianos. */
export const PAYPAL_CURRENCIES = ["USD", "EUR", "MXN"];
/** La Cajita de Payphone solo cobra en dólares. */
export const PAYPHONE_CURRENCIES = ["USD"];
