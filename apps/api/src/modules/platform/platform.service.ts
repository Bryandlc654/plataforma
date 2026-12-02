import { ForbiddenException, Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { ConfigService } from "@nestjs/config";
import { MediaService } from "../media/media.service";
import { decryptSecret, encryptSecret } from "../../common/payments/secrets-cipher";

export interface PlatformBranding {
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
}

export interface PlatformPaypalConfig {
  enabled: boolean;
  mode: "sandbox" | "live";
  clientId: string;
  secret: string;
}

export interface PlatformPayphoneConfig {
  enabled: boolean;
  token: string;
  storeId: string;
  /** De dónde salió el token: panel de administración o variable de entorno PAYPHONE_TOKEN. */
  source: "db" | "env" | "none";
}

export interface PlatformPaymentsConfig {
  paypal: PlatformPaypalConfig;
  payphone: PlatformPayphoneConfig;
}

const BRANDING_KEY = "branding";
const PAYMENTS_KEY = "payments";

const DEFAULT_BRANDING: PlatformBranding = {
  logoUrl: null,
  primaryColor: "#201b51",
  secondaryColor: "#f29200",
};

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

@Injectable()
export class PlatformService {
  constructor(
    private prisma: PrismaService,
    private mediaService: MediaService,
    private configService: ConfigService
  ) {}

  async getBranding(): Promise<PlatformBranding> {
    const row = await this.prisma.platformSetting.findUnique({ where: { key: BRANDING_KEY } });
    const value = (row?.value as Partial<PlatformBranding> | null) || {};
    return {
      logoUrl: typeof value.logoUrl === "string" && value.logoUrl.trim() ? value.logoUrl : null,
      primaryColor: this.normalizeColor(value.primaryColor, DEFAULT_BRANDING.primaryColor),
      secondaryColor: this.normalizeColor(value.secondaryColor, DEFAULT_BRANDING.secondaryColor),
    };
  }

  async updateBranding(user: any, input: Partial<PlatformBranding>): Promise<PlatformBranding> {
    this.assertEditor(user);
    const current = await this.getBranding();
    const next: PlatformBranding = {
      logoUrl:
        input.logoUrl === null
          ? null
          : typeof input.logoUrl === "string" && input.logoUrl.trim()
            ? input.logoUrl.trim()
            : current.logoUrl,
      primaryColor: this.normalizeColor(input.primaryColor, current.primaryColor),
      secondaryColor: this.normalizeColor(input.secondaryColor, current.secondaryColor),
    };

    if (input.primaryColor && !HEX_COLOR.test(input.primaryColor)) {
      throw new BadRequestException("El color primario debe tener formato hexadecimal (#RRGGBB)");
    }
    if (input.secondaryColor && !HEX_COLOR.test(input.secondaryColor)) {
      throw new BadRequestException("El color secundario debe tener formato hexadecimal (#RRGGBB)");
    }

    await this.prisma.platformSetting.upsert({
      where: { key: BRANDING_KEY },
      update: { value: next as any },
      create: { key: BRANDING_KEY, value: next as any },
    });

    return next;
  }

  async uploadLogo(user: any, file: Express.Multer.File): Promise<PlatformBranding> {
    this.assertEditor(user);
    if (!file) throw new BadRequestException("Selecciona una imagen para el logo");
    const { url } = await this.mediaService.uploadPlatformAsset(file);
    return this.updateBranding(user, { logoUrl: url });
  }

  /** Configuración con las credenciales descifradas. Solo para uso interno del backend. */
  async getPaymentsConfig(): Promise<PlatformPaymentsConfig> {
    const row = await this.prisma.platformSetting.findUnique({ where: { key: PAYMENTS_KEY } });
    const stored = (row?.value as any) || {};
    const pp = stored.paypal || {};
    const ph = stored.payphone || {};

    const dbToken = decryptSecret(ph.token);
    const envToken = (this.configService.get<string>("payphone.token") || "").trim();
    // Compatibilidad: antes Payphone solo se configuraba con PAYPHONE_TOKEN.
    const payphone: PlatformPayphoneConfig = dbToken
      ? { enabled: ph.enabled === true, token: dbToken, storeId: str(ph.storeId), source: "db" }
      : envToken
        ? { enabled: ph.enabled !== false, token: envToken, storeId: str(ph.storeId), source: "env" }
        : { enabled: false, token: "", storeId: str(ph.storeId), source: "none" };

    return {
      paypal: {
        enabled: pp.enabled === true,
        mode: pp.mode === "live" ? "live" : "sandbox",
        clientId: str(pp.clientId),
        secret: decryptSecret(pp.secret),
      },
      payphone,
    };
  }

  async getPaymentsPublic(user: any) {
    this.assertEditor(user);
    return this.toPublic(await this.getPaymentsConfig());
  }

  async updatePayments(user: any, input: any) {
    this.assertEditor(user);
    const row = await this.prisma.platformSetting.findUnique({ where: { key: PAYMENTS_KEY } });
    const stored = (row?.value as any) || {};
    const current = await this.getPaymentsConfig();

    const inPaypal = input?.paypal || {};
    const inPayphone = input?.payphone || {};

    const paypalSecret = nonEmpty(inPaypal.secret) ? inPaypal.secret.trim() : current.paypal.secret;
    const paypal = {
      enabled: inPaypal.enabled === undefined ? current.paypal.enabled : inPaypal.enabled === true,
      mode: (inPaypal.mode === undefined ? current.paypal.mode : inPaypal.mode === "live" ? "live" : "sandbox") as "sandbox" | "live",
      clientId: nonEmpty(inPaypal.clientId) ? inPaypal.clientId.trim() : current.paypal.clientId,
    };
    if (paypal.enabled && (!paypal.clientId || !paypalSecret)) {
      throw new BadRequestException("Para activar PayPal necesitas Client ID y Secret");
    }

    // El token de la variable de entorno no se copia a la base: solo se guarda uno nuevo si lo envían.
    const storedPayphoneToken = decryptSecret(stored.payphone?.token);
    const payphoneToken = nonEmpty(inPayphone.token) ? inPayphone.token.trim() : storedPayphoneToken;
    const payphone = {
      enabled: inPayphone.enabled === undefined ? current.payphone.enabled : inPayphone.enabled === true,
      storeId: typeof inPayphone.storeId === "string" ? inPayphone.storeId.trim() : current.payphone.storeId,
    };
    if (payphone.enabled && !payphoneToken && current.payphone.source !== "env") {
      throw new BadRequestException("Para activar Payphone necesitas el Token");
    }

    const next = {
      paypal: { ...paypal, secret: encryptSecret(paypalSecret) },
      payphone: { ...payphone, token: encryptSecret(payphoneToken) },
    };

    await this.prisma.platformSetting.upsert({
      where: { key: PAYMENTS_KEY },
      update: { value: next as any },
      create: { key: PAYMENTS_KEY, value: next as any },
    });

    return this.toPublic(await this.getPaymentsConfig());
  }

  async getPaypalCredentials(): Promise<PlatformPaypalConfig> {
    return (await this.getPaymentsConfig()).paypal;
  }

  async getPayphoneCredentials(): Promise<PlatformPayphoneConfig> {
    return (await this.getPaymentsConfig()).payphone;
  }

  private toPublic(config: PlatformPaymentsConfig) {
    return {
      paypal: {
        enabled: config.paypal.enabled,
        mode: config.paypal.mode,
        clientId: config.paypal.clientId,
        hasSecret: !!config.paypal.secret,
      },
      payphone: {
        enabled: config.payphone.enabled,
        storeId: config.payphone.storeId,
        hasToken: !!config.payphone.token,
        source: config.payphone.source,
      },
    };
  }

  private assertEditor(user: any) {
    const roles: string[] = user?.roles || [];
    if (!roles.includes("super_admin") && !roles.includes("platform_admin")) {
      throw new ForbiddenException("Solo el superadmin o el admin de plataforma pueden realizar esta acción");
    }
  }

  private normalizeColor(value: unknown, fallback: string): string {
    return typeof value === "string" && HEX_COLOR.test(value) ? value.toLowerCase() : fallback;
  }
}
