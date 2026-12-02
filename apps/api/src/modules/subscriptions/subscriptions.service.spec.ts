import { ForbiddenException } from "@nestjs/common";
import { SubscriptionsService, addBillingPeriod } from "./subscriptions.service";

const DAY = 24 * 60 * 60 * 1000;

function makePrisma() {
  const prisma: any = {
    plan: { findUnique: jest.fn() },
    tenant: { findUnique: jest.fn().mockResolvedValue({ id: "t1", product: "shop", settings: { subscriptionLapsedAt: "x", other: 1 } }), update: jest.fn().mockResolvedValue({}) },
    subscription: {
      findFirst: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: "sub-new", ...data })),
      create: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: "sub-new", ...data })),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    auditLog: { create: jest.fn().mockResolvedValue({}) },
  };
  prisma.$transaction = jest.fn((fn: any) => (typeof fn === "function" ? fn(prisma) : Promise.all(fn)));
  return prisma;
}

describe("addBillingPeriod", () => {
  it("mensual respeta fin de mes y anual suma un año", () => {
    expect(addBillingPeriod(new Date("2026-01-31T10:00:00Z"), "monthly").toISOString()).toBe("2026-02-28T10:00:00.000Z");
    expect(addBillingPeriod(new Date("2026-03-15T10:00:00Z"), "monthly").toISOString()).toBe("2026-04-15T10:00:00.000Z");
    expect(addBillingPeriod(new Date("2026-03-15T10:00:00Z"), "annual").toISOString()).toBe("2027-03-15T10:00:00.000Z");
  });
});

describe("SubscriptionsService.downgrade", () => {
  const future = new Date(Date.now() + 20 * DAY);
  const current = { id: "sub-1", planId: "pro", currentPeriodEnd: future, plan: { price: "20.00" } };

  it("no permite 'bajar' al mismo plan ni a uno del mismo precio (renovación gratis)", async () => {
    const prisma = makePrisma();
    prisma.subscription.findFirst.mockResolvedValue(current);
    const svc = new SubscriptionsService(prisma);

    prisma.plan.findUnique.mockResolvedValue({ id: "pro", price: "20.00", isActive: true, product: "shop" });
    await expect(svc.downgrade("t1", "pro")).rejects.toBeInstanceOf(ForbiddenException);

    prisma.plan.findUnique.mockResolvedValue({ id: "pro2", price: "20.00", isActive: true, product: "shop" });
    await expect(svc.downgrade("t1", "pro2")).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.subscription.update).not.toHaveBeenCalled();
  });

  it("sin plan vigente exige pago", async () => {
    const prisma = makePrisma();
    prisma.subscription.findFirst.mockResolvedValue(null);
    prisma.plan.findUnique.mockResolvedValue({ id: "basic", price: "5.00", isActive: true, product: "shop" });
    await expect(new SubscriptionsService(prisma).downgrade("t1", "basic")).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("bajar a uno más barato conserva la fecha de fin ya pagada", async () => {
    const prisma = makePrisma();
    prisma.subscription.findFirst.mockResolvedValue(current);
    prisma.plan.findUnique.mockResolvedValue({ id: "basic", price: "5.00", isActive: true, product: "shop", maxUsers: 1, maxSites: 1, maxStorage: 1 });
    await new SubscriptionsService(prisma).downgrade("t1", "basic");
    const data = prisma.subscription.update.mock.calls[0][0].data;
    expect(data).toEqual({ planId: "basic" });
  });

  it("rechaza planes de otro producto", async () => {
    const prisma = makePrisma();
    prisma.subscription.findFirst.mockResolvedValue(current);
    prisma.plan.findUnique.mockResolvedValue({ id: "food-basic", price: "5.00", isActive: true, product: "food" });
    await expect(new SubscriptionsService(prisma).downgrade("t1", "food-basic")).rejects.toThrow(/producto/);
  });
});

describe("SubscriptionsService.activatePaidSubscription", () => {
  it("renovación anticipada del mismo plan suma el período al actual", async () => {
    const prisma = makePrisma();
    const end = new Date(Date.now() + 10 * DAY);
    prisma.plan.findUnique.mockResolvedValue({ id: "pro", price: "20.00", billingInterval: "monthly" });
    prisma.subscription.findFirst.mockResolvedValue({ id: "sub-old", planId: "pro", currentPeriodEnd: end });
    await new SubscriptionsService(prisma).activatePaidSubscription("t1", "pro", { subscriptionId: "sub-new" });
    const data = prisma.subscription.update.mock.calls[0][0].data;
    expect(data.currentPeriodStart.getTime()).toBe(end.getTime());
    expect(data.currentPeriodEnd.getTime()).toBe(addBillingPeriod(end, "monthly").getTime());
    // quita la marca de plan vencido
    expect(prisma.tenant.update.mock.calls[0][0].data.settings).toEqual({ other: 1 });
  });

  it("plan anual dura un año", async () => {
    const prisma = makePrisma();
    prisma.plan.findUnique.mockResolvedValue({ id: "pro-anual", price: "200.00", billingInterval: "annual" });
    prisma.subscription.findFirst.mockResolvedValue(null);
    await new SubscriptionsService(prisma).activatePaidSubscription("t1", "pro-anual", { subscriptionId: "sub-new" });
    const data = prisma.subscription.update.mock.calls[0][0].data;
    expect(data.currentPeriodEnd.getTime() - data.currentPeriodStart.getTime()).toBeGreaterThanOrEqual(365 * DAY);
  });
});

describe("SubscriptionsService.checkAndSuspendExpired", () => {
  it("marca el plan vencido sin desactivar el tenant (así puede entrar a renovar)", async () => {
    const prisma = makePrisma();
    prisma.subscription.findMany.mockResolvedValue([{ id: "s1", tenantId: "t1", currentPeriodEnd: new Date(Date.now() - 5 * DAY) }]);
    prisma.subscription.findFirst.mockResolvedValue(null);
    prisma.tenant.findUnique.mockResolvedValue({ settings: { a: 1 } });
    await new SubscriptionsService(prisma).checkAndSuspendExpired();
    expect(prisma.subscription.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { status: "suspended" } }));
    const update = prisma.tenant.update.mock.calls[0][0];
    expect(update.data.isActive).toBeUndefined();
    expect(update.data.settings.a).toBe(1);
    expect(typeof update.data.settings.subscriptionLapsedAt).toBe("string");
  });
});
