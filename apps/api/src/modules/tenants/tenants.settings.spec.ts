import { TenantsService } from "./tenants.service";

function setup(settings: any) {
  const prisma: any = {
    userTenant: { findUnique: jest.fn().mockResolvedValue({ isOwner: true }) },
    tenant: {
      findUnique: jest.fn().mockResolvedValue({ id: "t1", name: "N", settings }),
      update: jest.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: "t1", ...data })),
    },
  };
  return { prisma, service: new TenantsService(prisma) };
}

const stored = {
  locale: "es",
  trial: { endsAt: "2026-01-01T00:00:00.000Z" },
  paymentGateway: { providers: { paypal: { secret: "enc:v1:xxx" } } },
};

describe("TenantsService: pasarelas y prueba protegidas", () => {
  it("getSettings no devuelve las credenciales de pago", async () => {
    const { service } = setup(stored);
    const out: any = await service.getSettings("t1", "u1");
    expect(out.settings.paymentGateway).toBeUndefined();
    expect(out.settings.trial).toBeDefined();
  });

  it("updateSettings ignora paymentGateway, trial y subscriptionLapsedAt", async () => {
    const { service, prisma } = setup({ ...stored, subscriptionLapsedAt: "2026-11-01" });
    const out: any = await service.updateSettings("t1", "u1", {
      locale: "en",
      trial: { endsAt: "2099-01-01" },
      subscriptionLapsedAt: null,
      paymentGateway: { providers: { paypal: { secret: "robado" } } },
    } as any);
    const saved = prisma.tenant.update.mock.calls[0][0].data.settings;
    expect(saved.locale).toBe("en");
    expect(saved.trial.endsAt).toBe("2026-01-01T00:00:00.000Z");
    expect(saved.subscriptionLapsedAt).toBe("2026-11-01");
    expect(saved.paymentGateway.providers.paypal.secret).toBe("enc:v1:xxx");
    expect(out.paymentGateway).toBeUndefined();
  });

  it("update solo cambia campos permitidos (no plan, límites ni estado)", async () => {
    const { service, prisma } = setup(stored);
    await service.update("t1", "u1", { name: "Nuevo", maxSites: 999, isActive: true, planId: "pro" } as any);
    expect(prisma.tenant.update.mock.calls[0][0].data).toEqual({ name: "Nuevo" });
  });
});
