import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

const DEFAULT_EXPIRED_CHECK_INTERVAL_MS = 60 * 60 * 1000;

@Injectable()
export class SubscriptionsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SubscriptionsService.name);
  private expiredCheckInterval: ReturnType<typeof setInterval> | null = null;

  constructor(private prisma: PrismaService) {}

  onModuleInit() {
    const configured = parseInt(
      process.env.SUBSCRIPTIONS_EXPIRED_CHECK_INTERVAL_MS || "",
      10
    );
    const intervalMs =
      Number.isFinite(configured) && configured > 0
        ? configured
        : DEFAULT_EXPIRED_CHECK_INTERVAL_MS;

    this.expiredCheckInterval = setInterval(() => {
      this.checkAndSuspendExpired().catch((err) =>
        this.logger.error(`Expired subscriptions check failed: ${err.message}`)
      );
    }, intervalMs);
  }

  onModuleDestroy() {
    if (this.expiredCheckInterval) clearInterval(this.expiredCheckInterval);
  }

  async getCurrent(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException("Tenant not found");
    const limits = {
      maxUsers: tenant.maxUsers || 0,
      maxSites: tenant.maxSites || 0,
      maxStorage: tenant.maxStorage || BigInt(0),
      storageUsed: tenant.storageUsed || BigInt(0),
    };
    const lapsed = !!(tenant.settings as any)?.subscriptionLapsedAt;

    const sub = await this.prisma.subscription.findFirst({
      where: { tenantId, status: "active" },
      include: { plan: true },
      orderBy: { currentPeriodEnd: "desc" },
    });

    if (!sub) {
      // Plan de pago vencido: se devuelve para que Facturación ofrezca renovarlo.
      const last = await this.prisma.subscription.findFirst({
        where: { tenantId, status: { in: ["suspended", "expired"] } },
        include: { plan: true },
        orderBy: { currentPeriodEnd: "desc" },
      });
      if (last && lapsed) {
        return {
          id: last.id,
          plan: last.plan,
          status: "expired",
          currentPeriodStart: last.currentPeriodStart,
          currentPeriodEnd: last.currentPeriodEnd,
          paymentMethod: last.paymentMethod,
          cancelAtPeriodEnd: false,
          lapsed: true,
          limits,
        };
      }
      return { plan: null, status: "free", currentPeriodEnd: null, lapsed, limits };
    }

    return {
      id: sub.id,
      plan: sub.plan,
      status: sub.status,
      currentPeriodStart: sub.currentPeriodStart,
      currentPeriodEnd: sub.currentPeriodEnd,
      paymentMethod: sub.paymentMethod,
      // Sin cobro automático: "cancelar" solo deja constancia de que no se renovará.
      cancelAtPeriodEnd: !!sub.canceledAt,
      lapsed: false,
      limits,
    };
  }

  /**
   * Aplica el plan gratuito de forma inmediata (no requiere pago).
   */
  private async applyFreePlan(tenantId: string, plan: any) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { settings: true, product: true } });
    if (plan.product && tenant?.product && plan.product !== tenant.product) {
      throw new BadRequestException("Este plan no corresponde a tu producto (Klibix Shop / Klibix Food)");
    }
    await this.prisma.$transaction([
      this.prisma.tenant.update({
        where: { id: tenantId },
        data: {
          planId: plan.id,
          subscriptionEndsAt: null,
          maxUsers: plan.maxUsers,
          maxSites: plan.maxSites,
          maxStorage: plan.maxStorage,
          settings: withoutLapse(tenant?.settings),
        },
      }),
      this.prisma.subscription.updateMany({
        where: { tenantId, status: { in: ["active", "pending", "suspended"] } },
        data: { status: "canceled", canceledAt: new Date() },
      }),
    ]);

    return { status: "free", plan };
  }

  /**
   * Cambia a un plan. Los planes de pago NO se activan aquí: requieren un pago
   * confirmado (ver BillingService y `activatePaidSubscription`).
   */
  async upgrade(tenantId: string, planId: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException("Plan not found");

    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException("Tenant not found");

    if (Number(plan.price) === 0) {
      return this.applyFreePlan(tenantId, plan);
    }

    throw new ForbiddenException(
      "Este plan requiere pago. Usa el enlace de pago para completar la suscripción."
    );
  }

  /**
   * Activa una suscripción de pago. Solo debe invocarse tras confirmar el pago
   * (webhook firmado o marcado manual por un admin).
   */
  async activatePaidSubscription(
    tenantId: string,
    planId: string,
    opts: { subscriptionId?: string; invoiceId?: string; paymentMethod?: string } = {}
  ) {
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException("Plan not found");
    if (Number(plan.price) === 0) {
      throw new BadRequestException("El plan gratuito no requiere activación de pago");
    }

    const now = new Date();

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.subscription.findFirst({
        where: { tenantId, status: "active" },
        orderBy: { currentPeriodEnd: "desc" },
      });

      // Renovación anticipada del mismo plan: el nuevo período empieza cuando termina el actual
      // (no se pierden los días ya pagados). Cambio de plan o plan vencido: empieza hoy.
      const renewFrom =
        existing && existing.id !== opts.subscriptionId && existing.planId === plan.id && existing.currentPeriodEnd > now
          ? existing.currentPeriodEnd
          : null;
      const periodStart = renewFrom ?? now;
      const periodEnd = addBillingPeriod(periodStart, (plan as any).billingInterval);

      const sub = opts.subscriptionId
        ? await tx.subscription.update({
            where: { id: opts.subscriptionId },
            data: {
              planId: plan.id,
              status: "active",
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
              paymentMethod: opts.paymentMethod || "payphone",
              canceledAt: null,
              endedAt: null,
            },
            include: { plan: true },
          })
        : await tx.subscription.create({
            data: {
              tenantId,
              planId: plan.id,
              status: "active",
              currentPeriodStart: periodStart,
              currentPeriodEnd: periodEnd,
              paymentMethod: opts.paymentMethod || "payphone",
            },
            include: { plan: true },
          });

      // Solo queda UNA suscripción activa por tenant.
      await tx.subscription.updateMany({
        where: { tenantId, status: "active", NOT: { id: sub.id } },
        data: { status: "canceled", canceledAt: now },
      });
      // Intentos de pago pendientes y suscripciones vencidas quedan cerrados.
      await tx.subscription.updateMany({
        where: { tenantId, status: "pending", NOT: { id: sub.id } },
        data: { status: "canceled", canceledAt: now },
      });
      await tx.subscription.updateMany({
        where: { tenantId, status: "suspended" },
        data: { status: "expired", endedAt: now },
      });

      const tenant = await tx.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
      await tx.tenant.update({
        where: { id: tenantId },
        data: {
          planId: plan.id,
          subscriptionEndsAt: periodEnd,
          maxUsers: plan.maxUsers,
          maxSites: plan.maxSites,
          maxStorage: plan.maxStorage,
          settings: withoutLapse(tenant?.settings),
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId,
          action: renewFrom ? "subscription.renewed" : "subscription.activated",
          resource: "Subscription",
          resourceId: sub.id,
          metadata: {
            planId: plan.id,
            invoiceId: opts.invoiceId || null,
            periodStart: periodStart.toISOString(),
            periodEnd: periodEnd.toISOString(),
          } as any,
        },
      });

      return sub;
    });
  }

  /**
   * Bajar de plan. A gratuito: inmediato. A uno de pago MÁS barato: cambia el plan y los
   * límites pero conserva la fecha de fin ya pagada (no regala días). Igual o más caro: pago.
   */
  async downgrade(tenantId: string, planId: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundException("Plan not found");
    if (!plan.isActive) throw new BadRequestException("Plan is not available");

    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { product: true } });
    if (!tenant) throw new NotFoundException("Tenant not found");
    if ((plan as any).product && (plan as any).product !== tenant.product) {
      throw new BadRequestException("Este plan no corresponde a tu producto (Klibix Shop / Klibix Food)");
    }

    // Bajar a gratuito: aplicar de inmediato.
    if (Number(plan.price) === 0) {
      return this.applyFreePlan(tenantId, plan);
    }

    const now = new Date();
    const current = await this.prisma.subscription.findFirst({
      where: { tenantId, status: "active", currentPeriodEnd: { gt: now } },
      include: { plan: true },
      orderBy: { currentPeriodEnd: "desc" },
    });

    // No es un downgrade (más caro, mismo precio, mismo plan o sin plan vigente): requiere pago.
    if (!current || current.planId === plan.id || Number(plan.price) >= Number(current.plan.price)) {
      throw new ForbiddenException("Para cambiar a este plan debes completar el pago.");
    }

    return this.prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.update({
        where: { id: current.id },
        data: { planId: plan.id },
        include: { plan: true },
      });
      await tx.tenant.update({
        where: { id: tenantId },
        data: { planId: plan.id, maxUsers: plan.maxUsers, maxSites: plan.maxSites, maxStorage: plan.maxStorage },
      });
      await tx.auditLog.create({
        data: {
          tenantId,
          action: "subscription.downgraded",
          resource: "Subscription",
          resourceId: sub.id,
          metadata: { fromPlanId: current.planId, toPlanId: plan.id, periodEnd: current.currentPeriodEnd.toISOString() } as any,
        },
      });
      return sub;
    });
  }

  async cancel(tenantId: string) {
    const sub = await this.prisma.subscription.findFirst({
      where: { tenantId, status: "active" },
      orderBy: { currentPeriodEnd: "desc" },
    });

    if (!sub) throw new NotFoundException("No active subscription");

    // El período ya está pagado: se mantiene el acceso hasta su fin y no se renueva.
    return this.prisma.subscription.update({
      where: { id: sub.id },
      data: { canceledAt: new Date() },
    });
  }

  async getHistory(tenantId: string) {
    return this.prisma.subscription.findMany({
      where: { tenantId },
      include: { plan: { select: { name: true, slug: true, price: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }

  /**
   * Suscripciones vencidas hace más de 3 días (período de gracia): quedan "suspended" y el
   * tenant se marca con `settings.subscriptionLapsedAt`. NO se desactiva el tenant: así el
   * owner puede seguir entrando a Facturación para renovar (el resto del panel queda
   * bloqueado por el JwtStrategy hasta que pague). Los sitios publicados no se ven afectados.
   */
  async checkAndSuspendExpired() {
    const now = new Date();
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

    const expired = await this.prisma.subscription.findMany({
      where: {
        status: "active",
        currentPeriodEnd: { lt: now },
      },
    });

    const toSuspend = expired.filter((sub) => sub.currentPeriodEnd <= threeDaysAgo);
    if (toSuspend.length === 0) return { processed: expired.length, suspended: 0 };

    const tenantIds = [...new Set(toSuspend.map((s) => s.tenantId))];
    await this.prisma.subscription.updateMany({
      where: { id: { in: toSuspend.map((s) => s.id) }, status: "active" },
      data: { status: "suspended" },
    });

    for (const tenantId of tenantIds) {
      // Si tiene otra suscripción vigente (p. ej. renovó), no se marca como vencido.
      const stillActive = await this.prisma.subscription.findFirst({
        where: { tenantId, status: "active", currentPeriodEnd: { gt: now } },
        select: { id: true },
      });
      if (stillActive) continue;
      const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
      const settings = (tenant?.settings as any) || {};
      if (settings.subscriptionLapsedAt) continue;
      await this.prisma.tenant.update({
        where: { id: tenantId },
        data: { settings: { ...settings, subscriptionLapsedAt: now.toISOString() } },
      });
    }

    this.logger.log(`${tenantIds.length} tenants con plan vencido (${toSuspend.length} subscriptions)`);
    return { processed: expired.length, suspended: toSuspend.length };
  }
}

/** Suma un período de facturación (mensual o anual) respetando el calendario. */
export function addBillingPeriod(start: Date, interval?: string | null): Date {
  const end = new Date(start.getTime());
  const day = end.getUTCDate();
  if (interval === "annual") {
    end.setUTCFullYear(end.getUTCFullYear() + 1);
  } else {
    end.setUTCMonth(end.getUTCMonth() + 1);
  }
  // 31 ene + 1 mes → 28/29 feb (no 2/3 mar).
  if (end.getUTCDate() !== day) end.setUTCDate(0);
  return end;
}

/** settings sin la marca de plan vencido. */
function withoutLapse(settings: unknown): any {
  const s = settings && typeof settings === "object" && !Array.isArray(settings) ? { ...(settings as any) } : {};
  delete s.subscriptionLapsedAt;
  return s;
}
