import {
  Injectable,
  Logger,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as crypto from "crypto";
import { PrismaService } from "../../prisma/prisma.service";
import { SubscriptionsService } from "../subscriptions/subscriptions.service";
import { PlatformService } from "../platform/platform.service";
import { PaypalClient } from "../../common/payments/paypal.client";
import { PayphoneClient } from "../../common/payments/payphone.client";

/** Horas que una factura de plan puede quedar pendiente antes de marcarse vencida. */
export const PENDING_INVOICE_TTL_HOURS = 24;
const PENDING_SWEEP_MS = 60 * 60 * 1000;

type PlanProvider = "paypal" | "payphone";

/**
 * Cobro de planes de la plataforma (el dinero entra a la cuenta de la plataforma,
 * configurada por el superadmin en Administración > Pagos).
 */
@Injectable()
export class BillingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BillingService.name);
  private sweepTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private subscriptionsService: SubscriptionsService,
    private platformService: PlatformService,
    private paypal: PaypalClient,
    private payphone: PayphoneClient,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === "test") return;
    this.sweepTimer = setInterval(() => {
      this.expireStalePendingInvoices().catch((err) => this.logger.warn(`Vencimiento de facturas pendientes falló: ${err?.message}`));
    }, PENDING_SWEEP_MS);
    this.sweepTimer.unref?.();
  }

  onModuleDestroy() {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }

  private getFrontendUrl(): string {
    return (
      this.configService.get<string>("FRONTEND_URL") ||
      this.configService.get<string>("NEXT_PUBLIC_APP_URL") ||
      "https://klibix.com"
    ).replace(/\/+$/, "");
  }

  async createInvoice(tenantId: string, subscriptionId: string, amount: number, currency = "USD") {
    return this.prisma.invoice.create({
      data: {
        tenantId,
        subscriptionId,
        amount,
        currency,
      },
    });
  }

  async getInvoices(tenantId: string) {
    if (!tenantId) throw new BadRequestException("Tenant ID is required");
    return this.prisma.invoice.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  async getInvoicesForTenantAdmin(tenantId: string) {
    if (!tenantId) throw new BadRequestException("Tenant ID is required");
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId, deletedAt: null } });
    if (!tenant) throw new NotFoundException("Tenant not found");
    return this.getInvoices(tenantId);
  }

  async getInvoiceById(id: string, requester?: any) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id },
    });
    if (!invoice) throw new BadRequestException("Invoice not found");

    if (!this.isSystemUser(requester)) {
      if (!requester?.tenantId) throw new ForbiddenException("Tenant context is required");
      if (invoice.tenantId !== requester.tenantId) {
        throw new ForbiddenException("You do not have access to this invoice");
      }
    }
    return invoice;
  }

  // ───────────────────────── Helpers de cobro ─────────────────────────

  private isSystemUser(requester?: any): boolean {
    const roles: string[] = requester?.roles || [];
    return roles.includes("super_admin") || roles.includes("platform_admin") || roles.includes("support");
  }

  /** Plan de pago válido para este tenant (activo, con precio y del mismo producto). */
  private async payablePlan(tenantId: string, planSlug: string) {
    if (!planSlug) throw new BadRequestException("Plan not found");
    const plan = await this.prisma.plan.findUnique({ where: { slug: String(planSlug) } });
    if (!plan) throw new BadRequestException("Plan not found");
    if (!plan.isActive) throw new BadRequestException("Plan is not available");
    if (Number(plan.price) <= 0) throw new BadRequestException("Free plan doesn't require payment");

    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId, deletedAt: null } });
    if (!tenant) throw new BadRequestException("Tenant not found");
    if ((plan as any).product && (plan as any).product !== tenant.product) {
      throw new BadRequestException("Este plan no corresponde a tu producto (Klibix Shop / Klibix Food)");
    }
    return plan;
  }

  /**
   * Crea la suscripción y la factura pendientes de un intento de pago. Los intentos
   * anteriores sin pagar del tenant se marcan vencidos (si igual llegan a pagarse, se
   * activan: el dinero ya se movió).
   */
  private async createPendingPlanInvoice(tenantId: string, plan: any, provider: PlanProvider) {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      await tx.invoice.updateMany({ where: { tenantId, status: "pending" }, data: { status: "expired" } });
      await tx.subscription.updateMany({ where: { tenantId, status: "pending" }, data: { status: "canceled", canceledAt: now } });

      const subscription = await tx.subscription.create({
        data: {
          tenantId,
          planId: plan.id,
          status: "pending",
          currentPeriodStart: now,
          currentPeriodEnd: now,
        },
      });
      const invoice = await tx.invoice.create({
        data: {
          tenantId,
          subscriptionId: subscription.id,
          amount: plan.price,
          currency: plan.currency || "USD",
          status: "pending",
          metadata: { planId: plan.id, planSlug: plan.slug, provider } as any,
        },
      });
      return { subscription, invoice };
    });
  }

  private async failInvoice(invoiceId: string, reason: string) {
    await this.prisma.invoice
      .updateMany({ where: { id: invoiceId, status: "pending" }, data: { status: "failed" } })
      .catch(() => undefined);
    this.logger.error(`Cobro de plan falló (factura ${invoiceId}): ${reason}`);
  }

  /**
   * Marca pagada la factura (de forma atómica) y activa el plan. Idempotente: si otra
   * petición ya la marcó, no se activa dos veces.
   */
  private async settleInvoice(
    invoice: { id: string; tenantId: string; subscriptionId: string; metadata: any; externalId: string | null },
    opts: { externalId: string | null; metadata: Record<string, unknown>; paymentMethod: string },
  ) {
    const subscription = await this.prisma.subscription.findUnique({ where: { id: invoice.subscriptionId } });
    if (!subscription) throw new NotFoundException("Subscription not found");

    const claimed = await this.prisma.invoice.updateMany({
      where: { id: invoice.id, status: { not: "paid" } },
      data: {
        status: "paid",
        paidAt: new Date(),
        externalId: opts.externalId ?? invoice.externalId,
        metadata: { ...((invoice.metadata as any) || {}), ...opts.metadata } as any,
      },
    });
    if (claimed.count === 0) {
      return { processed: true, action: "already_processed", invoiceId: invoice.id };
    }

    await this.subscriptionsService.activatePaidSubscription(invoice.tenantId, subscription.planId, {
      subscriptionId: subscription.id,
      invoiceId: invoice.id,
      paymentMethod: opts.paymentMethod,
    });

    return { processed: true, action: "activated", invoiceId: invoice.id };
  }

  /** Factura de un plan del tenant que se puede liquidar. */
  private async invoiceForSettlement(tenantId: string, invoiceId: string) {
    if (!invoiceId) throw new BadRequestException("Faltan datos del pago");
    const invoice = await this.prisma.invoice.findUnique({ where: { id: String(invoiceId) } });
    if (!invoice) throw new NotFoundException("Invoice not found");
    if (invoice.tenantId !== tenantId) throw new ForbiddenException("No tienes acceso a esta factura");
    return invoice;
  }

  /** Marca vencidas las facturas pendientes viejas y cancela sus suscripciones pendientes. */
  async expireStalePendingInvoices(now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - PENDING_INVOICE_TTL_HOURS * 60 * 60 * 1000);
    const stale = await this.prisma.invoice.findMany({
      where: { status: "pending", createdAt: { lt: cutoff } },
      select: { id: true, subscriptionId: true },
      take: 500,
    });
    if (stale.length === 0) return 0;
    await this.prisma.$transaction([
      this.prisma.invoice.updateMany({ where: { id: { in: stale.map((i) => i.id) }, status: "pending" }, data: { status: "expired" } }),
      this.prisma.subscription.updateMany({
        where: { id: { in: stale.map((i) => i.subscriptionId) }, status: "pending" },
        data: { status: "canceled", canceledAt: now },
      }),
    ]);
    this.logger.log(`Facturas de plan pendientes vencidas: ${stale.length}`);
    return stale.length;
  }

  // ───────────────────────── Métodos disponibles ─────────────────────────

  async getPaymentMethods() {
    try {
      const config = await this.platformService.getPaymentsConfig();
      return {
        paypal: {
          enabled: Boolean(config.paypal.enabled && config.paypal.clientId && config.paypal.secret),
          mode: config.paypal.mode,
        },
        payphone: { enabled: Boolean(config.payphone.enabled && config.payphone.token) },
      };
    } catch (err: any) {
      this.logger.warn(`No se pudo leer la configuración de pagos de la plataforma: ${err?.message}`);
      return { paypal: { enabled: false, mode: "sandbox" }, payphone: { enabled: false } };
    }
  }

  // ───────────────────────── Payphone (Botón de Pagos) ─────────────────────────

  async generatePaymentLink(tenantId: string, planSlug: string) {
    const plan = await this.payablePlan(tenantId, planSlug);

    const payphone = await this.platformService.getPayphoneCredentials();
    if (!payphone.enabled || !payphone.token) {
      // Sin pasarela configurada NO se simula el pago.
      throw new ServiceUnavailableException("La pasarela de pago no está configurada. Contacta al administrador.");
    }

    const { invoice } = await this.createPendingPlanInvoice(tenantId, plan, "payphone");
    const amountCents = Math.round(Number(plan.price) * 100);
    const frontend = this.getFrontendUrl();

    try {
      // Payphone agrega ?id=...&clientTransactionId=... a responseUrl: por eso va sin query propia.
      const { paymentUrl, paymentId } = await this.payphone.prepareButton({
        token: payphone.token,
        storeId: payphone.storeId || undefined,
        amountCents,
        currency: plan.currency || "USD",
        clientTransactionId: invoice.id,
        reference: `Plan ${plan.name}`,
        responseUrl: `${frontend}/dashboard/billing/success`,
        cancellationUrl: `${frontend}/dashboard/billing/cancel`,
      });

      await this.prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          metadata: { planId: plan.id, planSlug: plan.slug, provider: "payphone", payphonePaymentId: paymentId } as any,
        },
      });

      return {
        paymentUrl,
        amount: Number(plan.price),
        currency: plan.currency || "USD",
        plan: plan.name,
        invoiceId: invoice.id,
        paymentId,
      };
    } catch (error: any) {
      await this.failInvoice(invoice.id, error?.message || String(error));
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException("El servicio de pagos no está disponible en este momento");
    }
  }

  /**
   * Confirma con Payphone el pago de un plan (obligatorio: si no se confirma en 5 minutos,
   * Payphone revierte el cobro). Se llama desde la página de retorno con los parámetros
   * `id` y `clientTransactionId` que agrega Payphone.
   */
  async confirmPayphonePlanPayment(tenantId: string, id: string | number, clientTransactionId: string) {
    const txId = Number(id);
    const invoiceId = String(clientTransactionId || "").trim();
    if (!txId || !invoiceId) throw new BadRequestException("Faltan datos del pago");

    const invoice = await this.invoiceForSettlement(tenantId, invoiceId);
    if (invoice.status === "paid") {
      return { processed: true, action: "already_processed", invoiceId: invoice.id };
    }
    if ((invoice.metadata as any)?.provider && (invoice.metadata as any).provider !== "payphone") {
      throw new BadRequestException("Esta factura no se pagó con Payphone");
    }

    const payphone = await this.platformService.getPayphoneCredentials();
    // Aunque se haya desactivado después, un cobro ya hecho se confirma: solo se exige el token.
    if (!payphone.token) throw new ServiceUnavailableException("La pasarela de pago no está configurada");

    const confirmed = await this.payphone.confirmButton(
      payphone.token,
      txId,
      invoice.id,
      Math.round(Number(invoice.amount) * 100),
    );

    return this.settleInvoice(invoice, {
      externalId: confirmed.transactionId,
      metadata: {
        provider: "payphone",
        payphoneTransactionId: confirmed.transactionId,
        payphoneAuthorizationCode: confirmed.authorizationCode,
      },
      paymentMethod: "payphone",
    });
  }

  // ───────────────────────── PayPal ─────────────────────────

  async createPaypalPlanOrder(tenantId: string, planSlug: string) {
    const plan = await this.payablePlan(tenantId, planSlug);

    const paypal = await this.platformService.getPaypalCredentials();
    if (!paypal.enabled || !paypal.clientId || !paypal.secret) {
      throw new ServiceUnavailableException("PayPal no está configurado para la plataforma");
    }
    await this.paypal.accessToken(paypal);

    const { invoice } = await this.createPendingPlanInvoice(tenantId, plan, "paypal");
    const frontend = this.getFrontendUrl();

    try {
      const order = await this.paypal.createOrder(paypal, {
        referenceId: invoice.id,
        description: `Plan ${plan.name}`,
        amountCents: Math.round(Number(plan.price) * 100),
        currency: plan.currency || "USD",
        brandName: "Plataforma",
        noShipping: true,
        returnUrl: `${frontend}/dashboard/billing/success?provider=paypal&invoice=${invoice.id}`,
        cancelUrl: `${frontend}/dashboard/billing/cancel?invoice=${invoice.id}`,
      });
      if (!order.approveUrl) throw new BadRequestException("PayPal no devolvió el enlace de aprobación");

      await this.prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          externalId: order.id,
          metadata: { planId: plan.id, planSlug: plan.slug, provider: "paypal", paypalOrderId: order.id } as any,
        },
      });

      return {
        paymentUrl: order.approveUrl,
        orderId: order.id,
        invoiceId: invoice.id,
        amount: Number(plan.price),
        currency: plan.currency || "USD",
        plan: plan.name,
      };
    } catch (error: any) {
      await this.failInvoice(invoice.id, error?.message || String(error));
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException("El servicio de PayPal no está disponible");
    }
  }

  async capturePaypalPlanOrder(tenantId: string, invoiceId: string, orderId: string) {
    if (!orderId) throw new BadRequestException("Faltan datos del pago");
    const invoice = await this.invoiceForSettlement(tenantId, invoiceId);
    if (invoice.status === "paid") {
      return { processed: true, action: "already_processed", invoiceId: invoice.id };
    }
    const expectedOrder = (invoice.metadata as any)?.paypalOrderId || invoice.externalId;
    if (!expectedOrder || expectedOrder !== orderId) {
      throw new BadRequestException("La orden de PayPal no coincide con la factura");
    }

    const paypal = await this.platformService.getPaypalCredentials();
    if (!paypal.clientId || !paypal.secret) {
      throw new ServiceUnavailableException("PayPal no está configurado para la plataforma");
    }

    const result = await this.paypal.captureOrder(paypal, orderId);
    if (result.status !== "COMPLETED" || result.captureStatus !== "COMPLETED") {
      throw new BadRequestException("No se pudo confirmar el pago con PayPal");
    }

    const expectedCents = Math.round(Number(invoice.amount) * 100);
    const referenceOk = !result.referenceId || result.referenceId === invoice.id;
    if (!referenceOk || result.amountCents !== expectedCents || result.currency !== String(invoice.currency || "USD")) {
      // Se cobró algo distinto a la factura: se devuelve el dinero y no se activa nada.
      if (result.captureId) await this.paypal.refundCapture(paypal, result.captureId, "El monto no coincide con el plan.");
      await this.failInvoice(invoice.id, `monto/moneda/referencia no coinciden (${result.amountCents} ${result.currency})`);
      throw new BadRequestException("El monto pagado no coincide con la factura; el pago fue reembolsado");
    }

    return this.settleInvoice(invoice, {
      externalId: result.captureId || orderId,
      metadata: { provider: "paypal", paypalOrderId: orderId, paypalCaptureId: result.captureId },
      paymentMethod: "paypal",
    });
  }

  // ───────────────────────── Webhook firmado (integraciones) ─────────────────────────

  private verifyWebhookSignature(rawBody: Buffer | undefined, signature?: string): void {
    const secret = this.configService.get<string>("billing.webhookSecret");
    if (!secret) {
      throw new ServiceUnavailableException("Billing webhook is not configured");
    }
    if (!rawBody || !signature) {
      throw new ForbiddenException("Missing webhook signature");
    }

    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    const provided = String(signature).trim().toLowerCase();
    const a = Buffer.from(expected);
    const b = Buffer.from(provided);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new ForbiddenException("Invalid webhook signature");
    }
  }

  /**
   * Webhook genérico firmado con HMAC (BILLING_WEBHOOK_SECRET) para integraciones propias.
   * Payphone NO usa este webhook: sus pagos se confirman con `confirmPayphonePlanPayment`.
   */
  async processWebhook(payload: any, opts: { rawBody?: Buffer; signature?: string } = {}) {
    this.verifyWebhookSignature(opts.rawBody, opts.signature);

    const { transactionId, clientTransactionId, status, amount, currency } = payload || {};
    this.logger.log(`Billing webhook: invoice=${clientTransactionId} status=${status}`);

    if (status !== "approved" && status !== "success") {
      return { processed: false, reason: `Status: ${status}` };
    }
    if (!clientTransactionId) {
      return { processed: false, reason: "No client transaction id" };
    }

    const invoice = await this.prisma.invoice.findUnique({ where: { id: String(clientTransactionId) } });
    if (!invoice) return { processed: false, reason: "Invoice not found" };
    if (invoice.status === "paid") return { processed: true, action: "already_processed" };

    const expectedCents = Math.round(Number(invoice.amount) * 100);
    const paidCents = Number(amount);
    if (!Number.isFinite(paidCents) || paidCents !== expectedCents) {
      this.logger.warn(`Billing webhook amount mismatch for invoice ${invoice.id}: expected ${expectedCents} got ${amount}`);
      throw new BadRequestException("El monto pagado no coincide con la factura");
    }
    if (currency && String(currency) !== String(invoice.currency || "USD")) {
      throw new BadRequestException("La moneda no coincide con la factura");
    }

    return this.settleInvoice(invoice, {
      externalId: transactionId ? String(transactionId) : null,
      metadata: { webhook: payload },
      paymentMethod: (invoice.metadata as any)?.provider || "webhook",
    });
  }

  // ───────────────────────── Manual (admin) ─────────────────────────

  async markInvoiceAsPaid(invoiceId: string, externalId?: string, requester?: any) {
    if (!this.isSystemUser(requester)) {
      throw new ForbiddenException("Not allowed");
    }

    const existing = await this.prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!existing) throw new BadRequestException("Invoice not found");
    if (existing.status === "paid") return existing;

    if (Number(existing.amount) > 0) {
      await this.settleInvoice(existing, {
        externalId: externalId || null,
        metadata: { markedPaidBy: requester?.id || null },
        paymentMethod: "manual",
      });
    } else {
      await this.prisma.invoice.updateMany({
        where: { id: invoiceId, status: { not: "paid" } },
        data: { status: "paid", paidAt: new Date(), externalId: externalId || existing.externalId },
      });
    }
    return this.prisma.invoice.findUnique({ where: { id: invoiceId } });
  }
}
