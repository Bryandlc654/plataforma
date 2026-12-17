import { PAYPAL_CURRENCIES, PAYPHONE_CURRENCIES, storeCurrency } from "../orders/shipping";
import { codOffered, paypalReady, payphoneReady, readTenantPaymentGateway, transferReady } from "./tenant-payment-gateway";

/**
 * Métodos que el checkout de la tienda ofrece de verdad: una pasarela que no cobra en la moneda
 * de la tienda no se ofrece, y contra entrega se ofrece si está activo (o si no queda otro).
 * La misma regla la usan el HTML del checkout y la API que crea el pedido.
 */
export function checkoutPaymentOptions(settings: any) {
  const gateway = readTenantPaymentGateway(settings);
  const currency = storeCurrency(settings);
  const paypalOn = paypalReady(gateway.providers.paypal) && PAYPAL_CURRENCIES.includes(currency);
  const payphoneOn = payphoneReady(gateway.providers.payphone) && PAYPHONE_CURRENCIES.includes(currency);
  const transferOn = transferReady(gateway.transfer);
  const codOn = codOffered(gateway, paypalOn || payphoneOn || transferOn);
  const available = [...(codOn ? ["cod"] : []), ...(transferOn ? ["transfer"] : []), ...(paypalOn ? ["paypal"] : []), ...(payphoneOn ? ["payphone"] : [])] as Array<"cod" | "transfer" | "paypal" | "payphone">;
  const defaultMethod = available.includes(gateway.defaultMethod) ? gateway.defaultMethod : available[0];
  return { gateway, currency, paypalOn, payphoneOn, transferOn, codOn, defaultMethod };
}
