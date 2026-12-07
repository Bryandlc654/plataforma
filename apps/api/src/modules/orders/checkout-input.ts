import { BadRequestException } from "@nestjs/common";
import type { CreateOrderInput } from "./orders.service";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Valida el carrito que manda el checkout público. */
export function parseCheckoutItems(body: any): Array<{ productId: string; quantity: number }> {
  const itemsRaw = Array.isArray(body?.items) ? body.items : [];
  if (itemsRaw.length === 0 || itemsRaw.length > 50) {
    throw new BadRequestException("Carrito vacío o demasiados ítems");
  }
  const items = itemsRaw.map((i: any) => ({
    productId: String(i?.productId || ""),
    quantity: Math.floor(Number(i?.quantity) || 0),
  }));
  if (items.some((i: any) => !i.productId || i.quantity < 1 || i.quantity > 999)) {
    throw new BadRequestException("Ítems inválidos");
  }
  return items;
}

/**
 * Datos del pedido que llegan del checkout público (contra entrega, PayPal o Payphone).
 * La dirección va en su propio campo del pedido, no mezclada con las notas.
 */
export function checkoutOrderInput(
  body: any,
  items: Array<{ productId: string; quantity: number }>,
  paymentMethod: "cod" | "paypal" | "payphone",
): CreateOrderInput {
  const customerName = str(body?.customerName, 120);
  const customerPhone = str(body?.customerPhone, 40);
  if (!customerName || !customerPhone) throw new BadRequestException("Indica tu nombre y teléfono");
  return {
    items,
    customerName,
    customerPhone,
    customerEmail: str(body?.customerEmail, 120) || undefined,
    notes: str(body?.notes, 300) || undefined,
    couponCode: str(body?.couponCode, 40).toUpperCase() || undefined,
    paymentMethod,
    shipping: {
      fulfillment: body?.fulfillment,
      shippingZoneId: body?.shippingZoneId,
      address: body?.address,
      city: body?.city,
      addressReference: body?.addressReference,
    },
  };
}
