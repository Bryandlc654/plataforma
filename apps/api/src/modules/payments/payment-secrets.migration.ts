import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { encryptSecret, isEncryptedSecret } from "../../common/payments/secrets-cipher";

/**
 * Cifra, una vez al arrancar, las credenciales de pago que quedaron en texto plano de antes
 * (secret de PayPal y token de Payphone de los owners y de la plataforma). Es idempotente:
 * lo ya cifrado no se toca, así que puede correr en todas las instancias.
 */
@Injectable()
export class PaymentSecretsMigration implements OnApplicationBootstrap {
  private readonly logger = new Logger(PaymentSecretsMigration.name);

  constructor(private prisma: PrismaService) {}

  onApplicationBootstrap() {
    if (process.env.NODE_ENV === "test") return;
    // No bloquea el arranque.
    setTimeout(() => {
      this.run().catch((err) => this.logger.warn(`No se pudieron cifrar credenciales antiguas: ${err?.message}`));
    }, 5000).unref?.();
  }

  async run(): Promise<{ tenants: number; platform: boolean }> {
    let tenants = 0;
    let cursor: string | undefined;
    for (;;) {
      const batch = await this.prisma.tenant.findMany({
        select: { id: true, settings: true },
        orderBy: { id: "asc" },
        take: 200,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      });
      if (batch.length === 0) break;
      cursor = batch[batch.length - 1].id;
      for (const t of batch) {
        if (!needsTenantMigration(t.settings)) continue;
        const done = await this.prisma.$transaction(async (tx) => {
          // Se relee dentro de la transacción para no pisar un cambio reciente.
          const fresh = await tx.tenant.findUnique({ where: { id: t.id }, select: { settings: true } });
          if (!fresh || !needsTenantMigration(fresh.settings)) return false;
          await tx.tenant.update({ where: { id: t.id }, data: { settings: encryptTenantSettings(fresh.settings) } });
          return true;
        });
        if (done) tenants++;
      }
      if (batch.length < 200) break;
    }

    let platform = false;
    const row = await this.prisma.platformSetting.findUnique({ where: { key: "payments" } });
    const value = (row?.value as any) || null;
    if (value && (plain(value.paypal?.secret) || plain(value.payphone?.token))) {
      const next = {
        ...value,
        ...(value.paypal ? { paypal: { ...value.paypal, secret: encryptSecret(value.paypal.secret || "") } } : {}),
        ...(value.payphone ? { payphone: { ...value.payphone, token: encryptSecret(value.payphone.token || "") } } : {}),
      };
      await this.prisma.platformSetting.update({ where: { key: "payments" }, data: { value: next } });
      platform = true;
    }

    if (tenants || platform) this.logger.log(`Credenciales de pago cifradas: ${tenants} negocios${platform ? " + plataforma" : ""}`);
    return { tenants, platform };
  }
}

function plain(v: unknown): boolean {
  return typeof v === "string" && v.trim().length > 0 && !isEncryptedSecret(v);
}

function needsTenantMigration(settings: unknown): boolean {
  const p = (settings as any)?.paymentGateway?.providers;
  return !!p && (plain(p.paypal?.secret) || plain(p.payphone?.token));
}

function encryptTenantSettings(settings: any) {
  const providers = settings.paymentGateway.providers;
  return {
    ...settings,
    paymentGateway: {
      ...settings.paymentGateway,
      providers: {
        ...providers,
        ...(providers.paypal ? { paypal: { ...providers.paypal, secret: encryptSecret(providers.paypal.secret || "") } } : {}),
        ...(providers.payphone ? { payphone: { ...providers.payphone, token: encryptSecret(providers.payphone.token || "") } } : {}),
      },
    },
  };
}
