import { Injectable, BadRequestException, ForbiddenException, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { OrdersService } from "../orders/orders.service";
import { checkoutOrderInput, parseCheckoutItems } from "../orders/checkout-input";
import { PAYPAL_CURRENCIES, PAYPHONE_CURRENCIES, storeCurrency } from "../orders/shipping";
import { PaypalClient } from "../../common/payments/paypal.client";
import { PayphoneClient } from "../../common/payments/payphone.client";
import {
  TenantPaymentGateway,
  TenantPaymentMethod,
  paypalReady,
  payphoneReady,
  readTenantPaymentGateway,
  serializeTenantPaymentGateway,
} from "./tenant-payment-gateway";

/** Moneda de respaldo para pedidos viejos que no la guardaron. */
const PAYPAL_CURRENCY = "USD";
const PAYPHONE_CURRENCY = "USD";

/**
 * Cobros en línea de las tiendas de los owners. Cada owner configura SUS credenciales
 * (el dinero va a su cuenta); la plataforma solo integra las pasarelas.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private ordersService: OrdersService,
    private paypal: PaypalClient,
    private payphone: PayphoneClient,
  ) {}

  private async loadTenant(tenantId: string): Promise<{ name: string; gateway: TenantPaymentGateway; currency: string }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true, settings: true },
    });
    if (!tenant) throw new NotFoundException("Tenant not found");
    return { name: tenant.name, gateway: readTenantPaymentGateway(tenant.settings), currency: storeCurrency(tenant.settings) };
  }

  private async loadPaymentGateway(tenantId: string): Promise<TenantPaymentGateway> {
    return (await this.loadTenant(tenantId)).gateway;
  }

  private async isOwner(userId: string, tenantId: string): Promise<boolean> {
    if (!userId || !tenantId) return false;
    const membership = await this.prisma.userTenant.findUnique({
      where: { userId_tenantId: { userId, tenantId } },
      select: { isOwner: true },
    });
    return !!membership?.isOwner;
  }

  private toPublicConfig(gw: TenantPaymentGateway, includeToken: boolean) {
    const { paypal, payphone } = gw.providers;
    return {
      defaultMethod: gw.defaultMethod,
      canEdit: includeToken,
      cod: { enabled: gw.cod.enabled },
      transfer: gw.transfer,
      providers: {
        paypal: { enabled: paypal.enabled, mode: paypal.mode, clientId: paypal.clientId, hasSecret: !!paypal.secret },
        payphone: {
          enabled: payphone.enabled,
          mode: payphone.mode,
          // El token de la Cajita termina en el navegador del cliente, pero en el panel
          // solo lo ve el owner (los demás miembros solo saben si existe).
          token: includeToken ? payphone.token : "",
          hasToken: !!payphone.token,
          storeId: payphone.storeId,
        },
      },
    };
  }

  async getConfig(tenantId: string, userId?: string) {
    const gw = await this.loadPaymentGateway(tenantId);
    return this.toPublicConfig(gw, await this.isOwner(userId || "", tenantId));
  }

  async updateConfig(tenantId: string, userId: string, dto: any) {
    if (!(await this.isOwner(userId, tenantId))) {
      throw new ForbiddenException("Only tenant owner can update payment settings");
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { settings: true },
    });
    if (!tenant) throw new NotFoundException("Tenant not found");

    const settings = (tenant.settings as any) || {};
    const current = readTenantPaymentGateway(settings);
    const inPaypal = dto?.providers?.paypal || {};
    const inPayphone = dto?.providers?.payphone || {};
    const text = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim() : fallback);

    const next: TenantPaymentGateway = {
      defaultMethod: (["paypal", "payphone", "transfer"].includes(dto?.defaultMethod) ? dto.defaultMethod : "cod") as TenantPaymentMethod,
      cod: { enabled: dto?.cod?.enabled === undefined ? current.cod.enabled : dto.cod.enabled !== false },
      transfer: dto?.transfer === undefined
        ? current.transfer
        : {
            enabled: dto.transfer?.enabled === true,
            instructions: typeof dto.transfer?.instructions === "string" ? dto.transfer.instructions.trim().slice(0, 1000) : current.transfer.instructions,
          },
      providers: {
        paypal: {
          enabled: inPaypal.enabled === true,
          mode: inPaypal.mode === "live" ? "live" : "sandbox",
          clientId: text(inPaypal.clientId, current.providers.paypal.clientId),
          secret: text(inPaypal.secret, current.providers.paypal.secret),
        },
        payphone: {
          enabled: inPayphone.enabled === true,
          mode: inPayphone.mode === "live" ? "live" : "sandbox",
          token: text(inPayphone.token, current.providers.payphone.token),
          storeId: text(inPayphone.storeId, current.providers.payphone.storeId),
        },
      },
    };

    if (next.providers.paypal.enabled && !paypalReady(next.providers.paypal)) {
      throw new BadRequestException("Para activar PayPal necesitas Client ID y Secret");
    }
    if (next.providers.payphone.enabled && !payphoneReady(next.providers.payphone)) {
      throw new BadRequestException("Para activar Payphone necesitas Token y Store ID");
    }
    if (next.transfer.enabled && !next.transfer.instructions) {
      throw new BadRequestException("Para activar la transferencia escribe los datos de tu cuenta bancaria");
    }
    if (!next.cod.enabled && !next.transfer.enabled && !next.providers.paypal.enabled && !next.providers.payphone.enabled) {
      throw new BadRequestException("Deja al menos un método de pago activo: contra entrega, transferencia, PayPal o Payphone");
    }
    // El método preseleccionado tiene que estar activo.
    const enabled: TenantPaymentMethod[] = [
      ...(next.cod.enabled ? (["cod"] as const) : []),
      ...(next.transfer.enabled ? (["transfer"] as const) : []),
      ...(next.providers.paypal.enabled ? (["paypal"] as const) : []),
      ...(next.providers.payphone.enabled ? (["payphone"] as const) : []),
    ];
    if (!enabled.includes(next.defaultMethod)) next.defaultMethod = enabled[0];

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { settings: { ...settings, paymentGateway: serializeTenantPaymentGateway(next) } },
    });

    return this.toPublicConfig(next, true);
  }

  /** Valida el carrito público y crea el pedido local (reserva stock hasta que se paga o vence). */
  private async createLocalOrder(tenantId: string, body: any, paymentMethod: "paypal" | "payphone") {
    return this.ordersService.create(tenantId, checkoutOrderInput(body, parseCheckoutItems(body), paymentMethod));
  }

  /**
   * Marca pagado un pedido cuyo cobro ya está confirmado. Si el barrido de vencidos lo canceló
   * en paralelo, el dinero ya se movió: se recupera el pedido (y el stock si todavía hay).
   */
  private async markOrderPaid(order: { id: string; notes: string | null }, paymentReference: string) {
    const paidData = { status: "paid", paidAt: new Date(), paymentReference };
    const marked = await this.prisma.order.updateMany({ where: { id: order.id, status: "pending" }, data: paidData });
    if (marked.count > 0) {
      // Un pedido en línea recién existe de verdad cuando se paga: ahí se avisa al comprador y al vendedor.
      await this.ordersService.notifyOrder(order.id);
      return;
    }

    const reserved = await this.ordersService.reReserveStock(order.id);
    const note = reserved
      ? "Pago recibido después del vencimiento; stock reservado de nuevo."
      : "ATENCIÓN: pago recibido después del vencimiento y ya no hay stock suficiente. Contacta al cliente.";
    const recovered = await this.prisma.order.updateMany({
      where: { id: order.id, status: "cancelled" },
      data: { ...paidData, notes: order.notes ? `${order.notes}\n${note}` : note },
    });
    if (recovered.count > 0) await this.ordersService.notifyOrder(order.id);
  }

  // ───────────────────────── PayPal ─────────────────────────

  async createPaypalOrder(tenantId: string, body: any): Promise<{ paypalOrderId: string; orderId: string; totalAmount: string; currency: string }> {
    const { name, gateway, currency } = await this.loadTenant(tenantId);
    const paypal = gateway.providers.paypal;
    if (!paypal.enabled) throw new BadRequestException("Pago con PayPal no está activo para este sitio");
    if (!PAYPAL_CURRENCIES.includes(currency)) throw new BadRequestException(`PayPal no acepta pagos en ${currency}`);
    if (!paypalReady(paypal)) {
      throw new BadRequestException("PayPal no está configurado. Agrega tus credenciales en E-commerce > Pagos.");
    }
    // Se autentica antes de crear el pedido para no reservar stock con credenciales inválidas.
    await this.paypal.accessToken(paypal);

    const order = await this.createLocalOrder(tenantId, body, "paypal");
    const totalCents = Math.round(Number(order.totalAmount) * 100);

    let created: { id: string };
    try {
      created = await this.paypal.createOrder(paypal, {
        referenceId: order.id,
        description: `Pedido ${String(order.id).slice(0, 8).toUpperCase()}`,
        amountCents: totalCents,
        currency: order.currency || currency,
        brandName: name || "Tienda online",
        noShipping: true,
      });
    } catch (err) {
      // Sin orden de PayPal el pedido nunca se podrá pagar: se libera ya, sin esperar al barrido.
      await this.ordersService.releaseOrder(order.id).catch(() => undefined);
      throw err;
    }

    await this.prisma.order.update({
      where: { id: order.id },
      data: { paymentReference: created.id },
    });

    return { paypalOrderId: created.id, orderId: order.id, totalAmount: (totalCents / 100).toFixed(2), currency: order.currency || currency };
  }

  async capturePaypalOrder(tenantId: string, paypalOrderId: string, orderId: string) {
    const paypal = (await this.loadPaymentGateway(tenantId)).providers.paypal;
    if (!paypal.enabled) throw new BadRequestException("Pago con PayPal no está activo para este sitio");
    if (!paypalReady(paypal)) {
      throw new BadRequestException("PayPal no está configurado. Agrega tus credenciales en E-commerce > Pagos.");
    }

    const order = await this.prisma.order.findFirst({ where: { id: orderId, tenantId } });
    if (!order) throw new NotFoundException("Pedido no encontrado");
    // El pedido debe haberse creado para PayPal y con ESTA orden de PayPal: si no, se podría
    // pagar una orden barata y marcar como pagado otro pedido (p. ej. uno contra entrega).
    if (order.paymentMethod !== "paypal" || !order.paymentReference || order.paymentReference !== paypalOrderId) {
      throw new BadRequestException("La referencia de pago no coincide con el pedido");
    }
    if (order.paidAt || order.status === "paid") {
      return { orderId, status: "paid", paypalOrderId, captureId: null, alreadyPaid: true };
    }
    // Vencido o cancelado: no se captura (con PayPal aún no se movió dinero).
    if (order.status !== "pending") {
      throw new BadRequestException("Este pedido venció o fue cancelado; vuelve a hacer el pedido");
    }

    const result = await this.paypal.captureOrder(paypal, paypalOrderId);
    if (result.status !== "COMPLETED") {
      throw new BadRequestException(`El pago no fue completado (estado: ${result.status || "desconocido"})`);
    }

    // Lo cobrado debe ser exactamente este pedido: referencia, monto y moneda.
    const expectedCents = Math.round(Number(order.totalAmount) * 100);
    const referenceOk = !result.referenceId || result.referenceId === order.id;
    if (
      result.captureStatus !== "COMPLETED" ||
      !referenceOk ||
      !Number.isFinite(result.amountCents) ||
      result.amountCents !== expectedCents ||
      result.currency !== (order.currency || PAYPAL_CURRENCY)
    ) {
      if (result.captureId) await this.paypal.refundCapture(paypal, result.captureId, "El monto no coincide con el pedido.");
      throw new BadRequestException("El monto cobrado no coincide con el pedido; el pago fue reembolsado");
    }

    await this.markOrderPaid(order, result.captureId || paypalOrderId);

    return {
      orderId: order.id,
      status: "paid",
      paypalOrderId,
      captureId: result.captureId,
      totalAmount: String(order.totalAmount),
      currency: order.currency || PAYPAL_CURRENCY,
    };
  }

  // ───────────────────────── Payphone (Cajita de Pagos) ─────────────────────────

  async createPayphoneOrder(tenantId: string, body: any): Promise<{
    orderId: string;
    clientTransactionId: string;
    totalAmount: string;
    amount: number;
    currency: string;
    provider: { token: string; storeId: string; mode: string; defaultMethod: string };
  }> {
    const { gateway, currency } = await this.loadTenant(tenantId);
    const payphone = gateway.providers.payphone;
    if (!payphone.enabled) throw new BadRequestException("Pago con Payphone no está activo para este sitio");
    if (!payphoneReady(payphone)) {
      throw new BadRequestException("Payphone no está configurado. Agrega tu Token y Store ID en E-commerce > Pagos.");
    }
    if (!PAYPHONE_CURRENCIES.includes(currency)) throw new BadRequestException(`Payphone solo cobra en dólares (USD), no en ${currency}`);

    const order = await this.createLocalOrder(tenantId, body, "payphone");

    // El clientTransactionId de Payphone (máx 50 chars) se mapea al pedido vía paymentReference.
    await this.prisma.order.update({
      where: { id: order.id },
      data: { paymentReference: order.id },
    });

    const amountCents = Math.round(Number(order.totalAmount) * 100);

    return {
      orderId: order.id,
      clientTransactionId: order.id,
      totalAmount: (amountCents / 100).toFixed(2),
      amount: amountCents,
      currency: PAYPHONE_CURRENCY,
      provider: {
        // La Cajita de Payphone se inicializa en el navegador con este token (así funciona la integración).
        token: payphone.token,
        storeId: payphone.storeId,
        mode: payphone.mode,
        defaultMethod: "card",
      },
    };
  }

  async confirmPayphone(tenantId: string, id: string | number, clientTransactionId: string) {
    const payphone = (await this.loadPaymentGateway(tenantId)).providers.payphone;
    // Aunque el owner haya desactivado Payphone después, un cobro ya hecho se debe confirmar
    // (si no, Payphone lo revierte y el cliente queda sin pedido): solo se exige el token.
    if (!payphone.token) {
      throw new BadRequestException("Payphone no está configurado. Agrega tu Token y Store ID en E-commerce > Pagos.");
    }

    const txId = Number(id);
    const clientTxId = String(clientTransactionId || "").trim();
    if (!txId || !clientTxId) throw new BadRequestException("Faltan datos del pago");

    const order = await this.prisma.order.findFirst({
      where: { tenantId, id: clientTxId, paymentMethod: "payphone", source: { not: "food" } },
    });
    if (!order) throw new NotFoundException("Pedido no encontrado");
    if (order.paidAt || order.status === "paid") {
      return { orderId: order.id, status: "paid", payphoneTransactionId: order.paymentReference, alreadyPaid: true };
    }

    const confirmed = await this.payphone.confirmBox(payphone.token, txId, clientTxId, Math.round(Number(order.totalAmount) * 100));

    await this.markOrderPaid(order, confirmed.transactionId);

    return {
      orderId: order.id,
      status: "paid",
      payphoneTransactionId: confirmed.transactionId,
      authorizationCode: confirmed.authorizationCode,
      transactionStatus: confirmed.transactionStatus,
      amount: String(order.totalAmount),
      currency: order.currency || PAYPHONE_CURRENCY,
    };
  }
}
