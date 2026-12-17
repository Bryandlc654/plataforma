import { hasUnpublishedChanges } from "../publishing/published-snapshot";
import { CATALOG_SECTIONS } from "@plataforma/shared";
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { PrismaService } from "../../prisma/prisma.service";
import { CustomDomainsService } from "./custom-domains.service";
import { resolvePublicSiteUrl } from "../publishing/seo-helpers";
import { join } from "path";
import { existsSync, unlinkSync, mkdirSync, writeFileSync } from "fs";
import * as dns from "dns";
import { createR2Client, r2Bucket, r2KeyFromUrl, r2UrlFor } from "../../common/storage/r2";

const RESERVED_PATHS = [
  "api", "dashboard", "login", "register", "admin", "templates", "auth", "public", "static", "images", "fonts", "s",
  // Rutas propias de klibix.com: un sitio con este nombre quedaría tapado por la página de la plataforma.
  "blog", "paginas-web", "tienda-online", "menu-digital", "comparar", "precios", "plantillas", "guias", "ayuda", "contacto", "casos",
  "menu", "job", "terminos", "privacidad", "welcome", "invitacion", "sandbox", "forgot-password", "reset-password", "uploads",
];

@Injectable()
export class SitesService {
  constructor(
    private prisma: PrismaService,
    private domains: CustomDomainsService,
  ) {}

  async create(tenantId: string, dto: { name: string; templateId: string; subdomain?: string; domain?: string }) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true, isActive: true, maxSites: true, plan: { select: { slug: true, price: true } } },
    });
    if (!tenant) throw new NotFoundException("No se encontró tu cuenta.");
    if (!tenant.isActive) throw new ForbiddenException("Tu cuenta está suspendida. Contacta a soporte.");

    const siteCount = await this.prisma.site.count({ where: { tenantId, deletedAt: null } });
    if (siteCount >= tenant.maxSites) throw new ForbiddenException("Llegaste al límite de sitios de tu plan. Mejora tu plan para crear más.");

    let subdomain: string;
    if (dto.subdomain) {
      subdomain = dto.subdomain
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9-]/g, "")
        .replace(/^-|-$/g, "")
        .substring(0, 63);

      if (subdomain.length < 3) throw new ForbiddenException("El subdominio debe tener al menos 3 caracteres.");
      if (RESERVED_PATHS.includes(subdomain)) throw new ConflictException(`El dominio "${subdomain}" es reservado y no puede ser usado.`);

      const existing = await this.prisma.site.findUnique({ where: { subdomain }, select: { id: true } });
      if (existing) throw new ConflictException(`El dominio "${subdomain}" ya está siendo utilizado por otro usuario.`);
    } else {
      let base = dto.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .substring(0, 40);

      if (!base || RESERVED_PATHS.includes(base)) base = "site";
      subdomain = `${base}-${Math.random().toString(36).substring(2, 6)}`;

      const existing = await this.prisma.site.findUnique({ where: { subdomain }, select: { id: true } });
      if (existing) subdomain = `${base}-${Math.random().toString(36).substring(2, 8)}`;
    }

    if (!dto.templateId) throw new BadRequestException("Template is required to create a site");

    const template = await this.prisma.template.findUnique({
      where: { id: dto.templateId },
      select: { id: true, isActive: true, isPremium: true },
    });
    if (!template) throw new NotFoundException("Template not found");
    if (!template.isActive) throw new ForbiddenException("Template is not available");

    if (template.isPremium) {
      const hasPaidPlan = tenant.plan && tenant.plan.slug !== "free" && Number(tenant.plan.price) > 0;
      const activeSub = await this.prisma.subscription.findFirst({
        where: { tenantId, status: "active" },
        select: { id: true },
      });
      if (!hasPaidPlan && !activeSub) throw new ForbiddenException("This template requires a paid plan");
    }

    if (dto.domain) {
      const cleanDomain = dto.domain.toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "").trim();
      const reserved = ["klibix.com", "www.klibix.com", "plataforma-api-rkav7vkxia-uc.a.run.app"];
      if (reserved.includes(cleanDomain)) throw new ConflictException("Este dominio está reservado para la plataforma.");
      if (cleanDomain.endsWith(".klibix.com") || cleanDomain.endsWith(".run.app") || cleanDomain.endsWith(".vercel.app")) throw new ConflictException("No puedes usar un subdominio de la plataforma como dominio de sitio.");
      const existingDomain = await this.prisma.site.findUnique({ where: { domain: cleanDomain }, select: { id: true } });
      if (existingDomain) throw new ConflictException(`Domain "${cleanDomain}" is already in use`);
      dto.domain = cleanDomain;
    }

    const site = await this.prisma.$transaction(async (tx) => {
      const template = await tx.template.findUnique({
        where: { id: dto.templateId },
        select: {
          name: true,
          globalStyles: true,
          pages: {
            select: {
              name: true, slug: true, path: true, isDefault: true, sortOrder: true,
              blocks: { select: { type: true, content: true, styles: true, sortOrder: true } },
            },
            orderBy: { sortOrder: "asc" },
          },
        },
      });

      const site = await tx.site.create({
        data: {
          tenantId,
          name: dto.name,
          subdomain,
          domain: dto.domain,
          templateId: dto.templateId,
          settings: template?.globalStyles ? ({ globalStyles: template.globalStyles } as any) : {},
          isPublished: false,
        },
        select: { id: true, tenantId: true, subdomain: true, domain: true },
      });

      if (template) {
        for (const tPage of template.pages) {
          const sitePage = await tx.sitePage.create({
            data: {
              siteId: site.id,
              name: tPage.name,
              slug: tPage.slug,
              path: tPage.path,
              isDefault: tPage.isDefault,
              sortOrder: tPage.sortOrder,
            },
            select: { id: true },
          });

          if (tPage.blocks.length > 0) {
            await tx.pageBlock.createMany({
              data: tPage.blocks.map((b) => ({
                sitePageId: sitePage.id,
                type: b.type,
                content: withSiteBrand(b.type, b.content, template.name, dto.name) as any,
                styles: b.styles as any,
                sortOrder: b.sortOrder,
              })),
            });
          }
        }
      }

      await tx.auditLog.create({
        data: { tenantId, action: "site.create", resource: "Site", resourceId: site.id },
      });

      return site;
    });

    let domainStatus: any = null;
    if (site.domain) {
      domainStatus = await this.domains.addDomain(site.domain);
    }

    const fullSite = await this.findById(site.id, tenantId);
    return { ...fullSite, url: resolvePublicSiteUrl(site), domainStatus };
  }

  async findAll(tenantId: string, filters?: { page?: number; limit?: number }) {
    const page = Math.max(1, filters?.page || 1);
    const limit = Math.min(100, Math.max(1, filters?.limit || 50));

    const [items, total] = await Promise.all([
      this.prisma.site.findMany({
        where: { tenantId, deletedAt: null },
        select: {
          id: true, name: true, subdomain: true, domain: true, isPublished: true,
          primaryColor: true, logoUrl: true, faviconUrl: true, createdAt: true, updatedAt: true, settings: true,
          _count: { select: { pages: true } },
        template: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.site.count({ where: { tenantId, deletedAt: null } }),
    ]);

    // Solo se envía si el sitio ya fue personalizado; no el JSON completo de ajustes.
    const slim = items.map(({ settings, ...site }) => ({ ...site, customized: !!(settings as any)?.setup?.customized }));
    return { items: slim, total, page, limit };
  }

  /** ¿Algún sitio del negocio tiene un checkout o una sección de productos de tienda? */
  private async hasStoreSections(tenantId: string): Promise<boolean> {
    const productSections = [...CATALOG_SECTIONS].map((key) => {
      const [variant, type] = key.split("/");
      return { type, content: { path: "$.variant", equals: variant } };
    });
    const block = await this.prisma.pageBlock.findFirst({
      where: {
        page: { site: { tenantId, deletedAt: null } },
        OR: [{ type: "checkout" }, ...productSections],
      },
      select: { id: true },
    });
    return !!block;
  }

  async getCapabilities(tenantId: string) {
    const sites = await this.prisma.site.findMany({
      where: { tenantId, deletedAt: null },
      select: {
        template: {
          select: { name: true, description: true, tags: true, category: { select: { slug: true } } },
        },
      },
      take: 20,
    });

    let bookings = false;
    let ecommerce = false;

    for (const site of sites) {
      const t = site.template;
      if (!t) continue;

      const tags: string[] = Array.isArray(t.tags)
        ? t.tags.map(String)
        : typeof t.tags === "string"
          ? (t.tags as string).split(",").map((x) => x.trim().toLowerCase()).filter(Boolean)
          : [];
      const haystack = `${t.name || ""} ${t.description || ""} ${tags.join(" ")}`.toLowerCase();

      if (!bookings) {
        const tagged = tags.some((x) => ["bookings", "booking", "reservas", "reserva", "citas", "cita"].includes(x));
        const named = /reservas|reserva|booking|agend|agenda|citas|cita online|barber|sal[oó]n|cl[ií]nic|spa|consultorio|restaurante|cafeter[ií]a|bar|mesa/.test(haystack);
        if (tagged || named) bookings = true;
      }

      if (!ecommerce) {
        const isEcommerceCat = t.category?.slug === "ecommerce" || t.category?.slug === "e-commerce";
        const tagged = tags.some((x) => ["ecommerce", "e-commerce", "tienda", "shop"].includes(x));
        const named = /ecommerce|e-commerce|tienda online|shop|cat[aá]logo de productos|venta online|carrito/.test(haystack);
        if (isEcommerceCat || tagged || named) ecommerce = true;
      }

      if (bookings && ecommerce) break;
    }

    // Por las secciones del sitio: un checkout o una sección de productos con carrito hacen
    // de un sitio una tienda, aunque se cambie el nombre, categoría o etiquetas de la plantilla.
    if (!ecommerce) ecommerce = await this.hasStoreSections(tenantId);

    if (!ecommerce) {
      const [productCount, orderCount] = await Promise.all([
        this.prisma.product.count({ where: { tenantId } }),
        this.prisma.order.count({ where: { tenantId } }),
      ]);
      if (productCount > 0 || orderCount > 0) ecommerce = true;
    }

    return { bookings, ecommerce };
  }

  async findById(id: string, tenantId?: string) {
    const where: any = { id, deletedAt: null };
    if (tenantId) where.tenantId = tenantId;

    const site = await this.prisma.site.findFirst({
      where,
      select: {
        id: true, tenantId: true, name: true, subdomain: true, domain: true,
        templateId: true, isPublished: true, primaryColor: true, seoTitle: true, seoDesc: true,
        logoUrl: true, faviconUrl: true, settings: true, publishedAt: true, createdAt: true, updatedAt: true,
        publishedSnapshot: true,
        pages: {
          select: {
            id: true, name: true, slug: true, path: true, isDefault: true, sortOrder: true, seoTitle: true, seoDesc: true, isPublished: true,
            blocks: {
              select: { id: true, type: true, content: true, styles: true, sortOrder: true },
              orderBy: { sortOrder: "asc" },
            },
          },
          orderBy: { sortOrder: "asc" },
        },
        template: { select: { id: true, name: true } },
      },
    });
    if (!site) throw new NotFoundException("Sitio no encontrado.");
    // La copia publicada no se envía al editor: solo si el borrador difiere de ella.
    const { publishedSnapshot, ...rest } = site as any;
    return { ...rest, hasUnpublishedChanges: rest.isPublished ? hasUnpublishedChanges(publishedSnapshot, rest.pages) : false };
  }

  async update(id: string, tenantId: string, data: {
    name?: string;
    domain?: string | null;
    primaryColor?: string;
    seoTitle?: string;
    seoDesc?: string;
    settings?: any;
    logoUrl?: string;
    faviconUrl?: string;
  }) {
    const current = await this.prisma.site.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, domain: true },
    });
    if (!current) throw new NotFoundException("Sitio no encontrado.");

    if (data.domain) {
      data.domain = data.domain.toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "").trim();
      const reserved = ["klibix.com", "www.klibix.com", "plataforma-api-rkav7vkxia-uc.a.run.app"];
      if (reserved.includes(data.domain)) throw new ConflictException("Este dominio está reservado para la plataforma.");
      if (data.domain.endsWith(".klibix.com") || data.domain.endsWith(".run.app") || data.domain.endsWith(".vercel.app")) throw new ConflictException("No puedes usar un subdominio de la plataforma como dominio de sitio.");
      const existing = await this.prisma.site.findUnique({ where: { domain: data.domain }, select: { id: true } });
      if (existing && existing.id !== id) throw new ConflictException("Este dominio ya está en uso.");
    }

    const oldDomain = current.domain || undefined;
    const newDomain = data.domain || undefined;

    if (oldDomain !== newDomain) {
      if (oldDomain) await this.domains.removeDomain(oldDomain);
      if (newDomain) await this.domains.addDomain(newDomain);
    }

    const allowed: (keyof NonNullable<typeof data>)[] = ["name", "domain", "primaryColor", "seoTitle", "seoDesc", "settings", "logoUrl", "faviconUrl"];
    const cleanData: any = {};
    for (const key of allowed) {
      if (data[key] !== undefined) cleanData[key] = data[key];
    }

    const site = await this.prisma.site.update({
      where: { id },
      data: cleanData,
      select: {
        id: true, tenantId: true, name: true, subdomain: true, domain: true,
        primaryColor: true, seoTitle: true, seoDesc: true, logoUrl: true, faviconUrl: true,
        settings: true, isPublished: true, createdAt: true, updatedAt: true,
      },
    });

    return {
      ...site,
      domainStatus: newDomain ? await this.domains.getDomainStatus(newDomain) : null,
    };
  }

  async remove(id: string, tenantId: string) {
    const site = await this.prisma.site.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, domain: true },
    });
    if (!site) throw new NotFoundException("Sitio no encontrado.");

    if (site.domain) await this.domains.removeDomain(site.domain);

    return this.prisma.site.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true, deletedAt: true },
    });
  }

  async checkDomainDns(id: string, tenantId: string, domain: string) {
    const site = await this.prisma.site.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true },
    });
    if (!site) throw new NotFoundException("Sitio no encontrado.");

    const cleanDomain = domain.toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "").trim();

    const hostingConfigured = this.domains.isConfigured;
    const status = hostingConfigured ? await this.domains.getDomainStatus(cleanDomain) : null;
    const hosting = status && !status.error ? status : null;
    const expectedIp = this.domains.dnsTargets().a;

    let resolvedIps: string[] = [];
    try {
      resolvedIps = await dns.promises.resolve4(cleanDomain);
    } catch {}

    // Vercel informa si el DNS está bien; en Google Cloud además el dominio debe resolver
    // a la IP del balanceador y su certificado debe estar activo.
    const isMisconfigured = Boolean(hosting && (hosting.misconfigured === true || hosting.verified === false));
    const resolvesToPlatform =
      this.domains.provider.name === "gcp" && expectedIp ? resolvedIps.includes(expectedIp) : resolvedIps.length > 0;
    const pointsToServer = resolvesToPlatform && !isMisconfigured;

    return {
      domain: cleanDomain,
      pointsToServer,
      resolvedIps,
      serverIp: expectedIp || process.env.SERVER_IP || "IP del servidor",
      hosting,
      hostingProvider: this.domains.provider.name,
      hostingConfigured,
    };
  }

  /** Sube el APK a almacenamiento remoto (R2). En producción es obligatorio. */
  async storeApk(buffer: Buffer, _originalName: string): Promise<string> {
    const client = createR2Client();
    if (client && r2Bucket()) {
      const key = `apk/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.apk`;
      await client.send(new PutObjectCommand({
        Bucket: r2Bucket(),
        Key: key,
        Body: buffer,
        ContentType: "application/vnd.android.package-archive",
      }));
      return r2UrlFor(key);
    }
    if (process.env.NODE_ENV === "production") {
      throw new ServiceUnavailableException(
        "El almacenamiento remoto (R2) no está configurado; no se puede subir el APK en producción."
      );
    }
    const dir = join(process.cwd(), "uploads", "apk");
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.apk`;
    writeFileSync(join(dir, filename), buffer);
    return `/uploads/apk/${filename}`;
  }

  private async deleteStoredApk(url?: string) {
    if (!url) return;
    const key = r2KeyFromUrl(url);
    if (key) {
      const client = createR2Client();
      if (client && r2Bucket()) {
        try { await client.send(new DeleteObjectCommand({ Bucket: r2Bucket(), Key: key })); } catch {}
      }
      return;
    }
    const filename = url.split("/").pop();
    if (filename) {
      const filePath = join(process.cwd(), "uploads", "apk", filename);
      if (existsSync(filePath)) {
        try { unlinkSync(filePath); } catch {}
      }
    }
  }

  async setApk(id: string, tenantId: string, dto: { apkUrl: string; apkVersion: string; apkName: string; apkSize: number }) {
    const site = await this.prisma.site.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, settings: true },
    });
    if (!site) throw new NotFoundException("Sitio no encontrado.");

    const settings = ((site.settings as any) || {});

    await this.deleteStoredApk(settings.apkUrl);

    return this.prisma.site.update({
      where: { id },
      data: {
        settings: {
          ...settings,
          apkUrl: dto.apkUrl,
          apkVersion: dto.apkVersion,
          apkName: dto.apkName,
          apkSize: dto.apkSize,
        },
      },
      select: { id: true, settings: true },
    });
  }

  async removeApk(id: string, tenantId: string) {
    const site = await this.prisma.site.findFirst({
      where: { id, tenantId, deletedAt: null },
      select: { id: true, settings: true },
    });
    if (!site) throw new NotFoundException("Sitio no encontrado.");

    const settings = ((site.settings as any) || {});

    await this.deleteStoredApk(settings.apkUrl);

    const { apkUrl, apkVersion, apkName, apkSize, ...rest } = settings;
    return this.prisma.site.update({
      where: { id },
      data: { settings: rest },
      select: { id: true, settings: true },
    });
  }
}

/**
 * Al crear un sitio desde una plantilla, el nombre del negocio reemplaza la marca de ejemplo
 * de la plantilla (p. ej. "URBAN NOIR") en el logo, el nombre del pie de página y el copyright.
 * Solo toca el encabezado y el pie, y solo textos que son la marca de la plantilla o están vacíos.
 */
export function withSiteBrand(type: string, content: unknown, templateName: string | null | undefined, siteName: string): unknown {
  const name = String(siteName || "").trim();
  if (!name || (type !== "header" && type !== "footer") || !content || typeof content !== "object") return content;
  const brand = String(templateName || "").trim();
  const next: Record<string, unknown> = { ...(content as Record<string, unknown>) };
  const isBrand = (v: unknown) => typeof v === "string" && !!brand && v.trim().toLowerCase() === brand.toLowerCase();
  const key = type === "header" ? "logoText" : "companyName";
  if (next[key] === undefined || next[key] === "" || isBrand(next[key])) next[key] = name;
  for (const k of ["logoText", "companyName", "brandName"]) if (isBrand(next[k])) next[k] = name;
  if (typeof next.copyright === "string" && brand) {
    next.copyright = next.copyright.replace(new RegExp(brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), name);
  }
  return next;
}
