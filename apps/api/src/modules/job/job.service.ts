import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { decryptSecret, encryptSecret } from "../../common/payments/secrets-cipher";
import { CREDENTIAL_TYPES, DOCUMENT_TYPES, isJobCategory, JOB_CATEGORIES, JobRole } from "./job-categories";
import { assertJobPublicText, last4, normalizeJobProfile, profileCompleteness, safeUrl } from "./job-profile";
import { JobFilesService } from "./job-files.service";
import { MediaService } from "../media/media.service";

const MAX_CREDENTIALS = 20;

function str(value: unknown, max: number): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function dateOrNull(value: unknown, field: string): Date | null {
  if (value === undefined || value === null || value === "") return null;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) throw new BadRequestException(`La fecha de ${field} no es válida`);
  return d;
}

export interface JobUser {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  tenantId: string | null;
  roles?: string[];
  permissions?: string[];
  isSuperAdmin?: boolean;
}

export function isJobAdmin(user: JobUser): boolean {
  return !!user?.isSuperAdmin || !!user?.roles?.includes("platform_admin") || !!user?.permissions?.includes("config.system");
}

@Injectable()
export class JobService {
  private readonly logger = new Logger(JobService.name);

  constructor(
    private prisma: PrismaService,
    private files: JobFilesService,
    private email: EmailService,
    private media: MediaService,
  ) {}

  categories() {
    return { categories: JOB_CATEGORIES, documentTypes: DOCUMENT_TYPES, credentialTypes: CREDENTIAL_TYPES };
  }

  private async profileOf(userId: string) {
    const profile = await this.prisma.jobProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException("Primero elige si vas a trabajar o a contratar.");
    return profile;
  }

  private presentIdentity(check: any) {
    if (!check) return null;
    return {
      id: check.id,
      documentType: check.documentType,
      documentLast4: check.documentLast4,
      country: check.country,
      fullName: check.fullName,
      status: check.status,
      reviewNote: check.status === "rejected" ? check.reviewNote : null,
      createdAt: check.createdAt,
      reviewedAt: check.reviewedAt,
    };
  }

  /** Perfil, verificaciones y lo que falta completar. `profile: null` = aún no eligió rol. */
  async me(user: JobUser) {
    const account = await this.prisma.user.findUnique({ where: { id: user.id }, select: { isVerified: true, email: true } });
    const profile = await this.prisma.jobProfile.findUnique({
      where: { userId: user.id },
      include: {
        credentials: { orderBy: { createdAt: "desc" } },
        identityChecks: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });
    if (!profile) return { profile: null, emailVerified: !!account?.isVerified, email: account?.email };
    const { credentials, identityChecks, ...rest } = profile;
    const verifiedCredentials = credentials.filter((c) => c.status === "verified").length;
    return {
      profile: { ...rest, hourlyRate: rest.hourlyRate === null ? null : Number(rest.hourlyRate) },
      email: account?.email,
      emailVerified: !!account?.isVerified,
      credentials: credentials.map((c) => ({ ...c, reviewNote: c.status === "rejected" ? c.reviewNote : null, reviewedBy: undefined })),
      identity: this.presentIdentity(identityChecks[0]),
      completeness: profileCompleteness(
        { ...rest, hourlyRate: rest.hourlyRate === null ? null : Number(rest.hourlyRate) },
        { emailVerified: !!account?.isVerified, verifiedCredentials },
      ),
    };
  }

  /** Primer ingreso: elige si será freelancer o cliente. */
  async start(user: JobUser, body: any) {
    const role = body?.role as JobRole;
    if (role !== "freelancer" && role !== "client") throw new BadRequestException("Elige si vas a trabajar o a contratar");
    if (!user.tenantId) throw new ForbiddenException("No tienes una cuenta de Klibix Job activa.");
    const tenant = await this.prisma.tenant.findUnique({ where: { id: user.tenantId }, select: { product: true, name: true } });
    if (tenant?.product !== "job") throw new ForbiddenException("Esta cuenta no es de Klibix Job.");
    const existing = await this.prisma.jobProfile.findUnique({ where: { userId: user.id } });
    if (existing) throw new ConflictException("Ya tienes un perfil de Klibix Job.");

    if (role === "freelancer" && !isJobCategory(body?.category)) throw new BadRequestException("Elige la categoría en la que trabajas");
    const fallbackName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim() || tenant.name;
    const displayName = str(body?.displayName, 80) || fallbackName;
    if (!displayName) throw new BadRequestException("Escribe tu nombre");

    await this.prisma.$transaction([
      this.prisma.jobProfile.create({
        data: {
          userId: user.id,
          tenantId: user.tenantId,
          role,
          displayName,
          category: role === "freelancer" ? body.category : null,
          companyName: role === "client" ? str(body?.companyName, 100) || null : null,
        },
      }),
      // El espacio toma el nombre de la persona (antes era la parte del correo).
      this.prisma.tenant.update({
        where: { id: user.tenantId },
        data: { name: role === "client" && str(body?.companyName, 100) ? str(body.companyName, 100) : displayName },
      }),
    ]);
    return this.me(user);
  }

  async updateProfile(user: JobUser, body: any) {
    const profile = await this.profileOf(user.id);
    if (!user.tenantId) throw new ForbiddenException("No tienes una cuenta de Klibix Job activa.");
    const tenantId = user.tenantId;
    const data = normalizeJobProfile(body, profile.role as JobRole);
    if (typeof data.avatarUrl === "string" && data.avatarUrl) {
      await this.assertPlatformMedia(tenantId, data.avatarUrl, "image");
    }
    if (Array.isArray(data.portfolio)) {
      for (const item of data.portfolio) {
        if (item?.mediaUrl && item?.mediaType) {
          await this.assertPlatformMedia(tenantId, String(item.mediaUrl), item.mediaType);
        }
      }
    }
    await this.prisma.jobProfile.update({ where: { id: profile.id }, data });
    return this.me(user);
  }

  /** El portafolio solo acepta imágenes o videos subidos a la plataforma (nada externo). */
  private async assertPlatformMedia(tenantId: string, url: string, kind: "image" | "video") {
    const relative = url.replace(/^https?:\/\/[^/]+/i, "");
    const media = await this.prisma.media.findFirst({
      where: { tenantId, OR: [{ url }, { url: relative }] },
      select: { mimeType: true },
    });
    if (!media) {
      throw new BadRequestException("Sube la imagen o el video desde tu panel. No se permiten enlaces externos.");
    }
    if (kind === "image" && !media.mimeType.startsWith("image/")) {
      throw new BadRequestException("Ese archivo no es una imagen.");
    }
    if (kind === "video" && !media.mimeType.startsWith("video/")) {
      throw new BadRequestException("Ese archivo no es un video.");
    }
  }

  async uploadPortfolioMedia(user: JobUser, file: Express.Multer.File) {
    const profile = await this.profileOf(user.id);
    if (profile.role !== "freelancer") throw new ForbiddenException("El portafolio es solo para freelancers.");
    if (!user.tenantId) throw new ForbiddenException("No tienes una cuenta de Klibix Job activa.");
    return this.media.uploadJobPortfolio(user.tenantId, file);
  }

  // ─── Certificaciones ───────────────────────────────────────────────────────

  async addCredential(user: JobUser, body: any) {
    const profile = await this.profileOf(user.id);
    if (profile.role !== "freelancer") throw new ForbiddenException("Las certificaciones son para freelancers.");
    const count = await this.prisma.jobCredential.count({ where: { profileId: profile.id } });
    if (count >= MAX_CREDENTIALS) throw new BadRequestException(`Puedes registrar hasta ${MAX_CREDENTIALS} certificaciones.`);

    const type = String(body?.type || "certification");
    if (!CREDENTIAL_TYPES[type]) throw new BadRequestException("Elige el tipo de certificación");
    const title = str(body?.title, 150);
    const issuer = str(body?.issuer, 150);
    if (!title) throw new BadRequestException("Escribe el nombre de la certificación");
    if (!issuer) throw new BadRequestException("Escribe quién la emitió");
    assertJobPublicText(title, "Certificación");
    assertJobPublicText(issuer, "Emisor de la certificación");
    const issuedAt = dateOrNull(body?.issuedAt, "emisión");
    const expiresAt = dateOrNull(body?.expiresAt, "vencimiento");
    if (issuedAt && issuedAt.getTime() > Date.now()) throw new BadRequestException("La fecha de emisión no puede ser futura");
    if (issuedAt && expiresAt && expiresAt <= issuedAt) throw new BadRequestException("El vencimiento debe ser posterior a la emisión");
    if (expiresAt && expiresAt.getTime() < Date.now()) throw new BadRequestException("Esa certificación ya venció");
    const credentialUrl = body?.credentialUrl ? safeUrl(body.credentialUrl) : null;
    if (body?.credentialUrl && !credentialUrl) throw new BadRequestException("El enlace de verificación no es válido");
    const fileId = body?.fileId ? String(body.fileId) : null;
    if (!fileId && !credentialUrl) throw new BadRequestException("Adjunta el certificado o un enlace para verificarlo");
    await this.files.assertOwned(user.id, "credential", [fileId]);

    await this.prisma.jobCredential.create({
      data: {
        profileId: profile.id,
        type,
        title,
        issuer,
        issuedAt,
        expiresAt,
        credentialId: str(body?.credentialId, 100) || null,
        credentialUrl,
        fileId,
      },
    });
    return this.me(user);
  }

  async removeCredential(user: JobUser, id: string) {
    const profile = await this.profileOf(user.id);
    const cred = await this.prisma.jobCredential.findFirst({ where: { id: String(id), profileId: profile.id } });
    if (!cred) throw new NotFoundException("Certificación no encontrada");
    await this.prisma.jobCredential.delete({ where: { id: cred.id } });
    await this.files.remove([cred.fileId]);
    return this.me(user);
  }

  // ─── Identidad ─────────────────────────────────────────────────────────────

  async submitIdentity(user: JobUser, body: any) {
    const profile = await this.profileOf(user.id);
    if (profile.identityStatus === "pending") throw new ConflictException("Ya enviaste tu identidad. Te avisaremos por correo cuando la revisemos.");
    if (profile.identityStatus === "verified") throw new ConflictException("Tu identidad ya está verificada.");

    const documentType = String(body?.documentType || "");
    if (!DOCUMENT_TYPES[documentType]) throw new BadRequestException("Elige el tipo de documento");
    const documentNumber = String(body?.documentNumber || "").replace(/[\s.-]/g, "").toUpperCase();
    if (!/^[0-9A-Z]{5,20}$/.test(documentNumber)) throw new BadRequestException("El número de documento no es válido");
    const country = str(body?.country, 60);
    if (!country) throw new BadRequestException("Elige el país que emitió el documento");
    const fullName = str(body?.fullName, 120);
    if (fullName.split(" ").length < 2) throw new BadRequestException("Escribe tu nombre completo, como aparece en el documento");
    const birthDate = dateOrNull(body?.birthDate, "nacimiento");
    if (!birthDate) throw new BadRequestException("Escribe tu fecha de nacimiento");
    const adult = new Date(birthDate);
    adult.setFullYear(adult.getFullYear() + 18);
    if (adult.getTime() > Date.now()) throw new BadRequestException("Debes ser mayor de edad para usar Klibix Job");
    if (birthDate.getFullYear() < 1900) throw new BadRequestException("La fecha de nacimiento no es válida");

    const frontFileId = body?.frontFileId ? String(body.frontFileId) : "";
    const backFileId = body?.backFileId ? String(body.backFileId) : null;
    const selfieFileId = body?.selfieFileId ? String(body.selfieFileId) : "";
    if (!frontFileId) throw new BadRequestException("Sube la foto del frente del documento");
    if (!backFileId && documentType !== "passport") throw new BadRequestException("Sube la foto del reverso del documento");
    if (!selfieFileId) throw new BadRequestException("Sube una selfie sosteniendo el documento");
    if (new Set([frontFileId, backFileId, selfieFileId].filter(Boolean)).size !== [frontFileId, backFileId, selfieFileId].filter(Boolean).length) {
      throw new BadRequestException("Usa una foto distinta para cada paso");
    }
    await this.files.assertOwned(user.id, "identity", [frontFileId, backFileId, selfieFileId]);

    await this.prisma.$transaction([
      this.prisma.jobIdentityCheck.create({
        data: {
          profileId: profile.id,
          documentType,
          documentNumber: encryptSecret(documentNumber),
          documentLast4: last4(documentNumber),
          country,
          fullName,
          birthDate,
          frontFileId,
          backFileId,
          selfieFileId,
        },
      }),
      this.prisma.jobProfile.update({ where: { id: profile.id }, data: { identityStatus: "pending" } }),
    ]);
    return this.me(user);
  }

  // ─── Revisión (equipo de Klibix) ───────────────────────────────────────────

  async adminSummary() {
    const [identityPending, credentialsPending, freelancers, clients, verified] = await Promise.all([
      this.prisma.jobIdentityCheck.count({ where: { status: "pending" } }),
      this.prisma.jobCredential.count({ where: { status: "pending" } }),
      this.prisma.jobProfile.count({ where: { role: "freelancer" } }),
      this.prisma.jobProfile.count({ where: { role: "client" } }),
      this.prisma.jobProfile.count({ where: { identityStatus: "verified" } }),
    ]);
    return { identityPending, credentialsPending, freelancers, clients, verified };
  }

  private statusFilter(status?: string) {
    return status && ["pending", "verified", "rejected"].includes(status) ? status : "pending";
  }

  async adminIdentityList(status?: string) {
    const rows = await this.prisma.jobIdentityCheck.findMany({
      where: { status: this.statusFilter(status) },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: { profile: { select: { id: true, role: true, displayName: true, country: true, user: { select: { email: true } } } } },
    });
    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      documentType: r.documentType,
      documentNumber: decryptSecret(r.documentNumber),
      country: r.country,
      fullName: r.fullName,
      birthDate: r.birthDate,
      frontFileId: r.frontFileId,
      backFileId: r.backFileId,
      selfieFileId: r.selfieFileId,
      reviewNote: r.reviewNote,
      reviewedAt: r.reviewedAt,
      createdAt: r.createdAt,
      profile: { id: r.profile.id, role: r.profile.role, displayName: r.profile.displayName, email: r.profile.user.email },
    }));
  }

  async adminCredentialList(status?: string) {
    const rows = await this.prisma.jobCredential.findMany({
      where: { status: this.statusFilter(status) },
      orderBy: { createdAt: "asc" },
      take: 100,
      include: { profile: { select: { id: true, displayName: true, category: true, user: { select: { email: true } } } } },
    });
    return rows.map(({ profile, ...c }) => ({
      ...c,
      profile: { id: profile.id, displayName: profile.displayName, category: profile.category, email: profile.user.email },
    }));
  }

  private decision(body: any) {
    const decision = body?.decision;
    if (decision !== "verified" && decision !== "rejected") throw new BadRequestException("Elige aprobar o rechazar");
    const note = str(body?.note, 500) || null;
    if (decision === "rejected" && !note) throw new BadRequestException("Escribe el motivo del rechazo: la persona lo verá para corregirlo");
    return { decision, note } as const;
  }

  async reviewIdentity(reviewer: JobUser, id: string, body: any) {
    const { decision, note } = this.decision(body);
    const check = await this.prisma.jobIdentityCheck.findUnique({
      where: { id: String(id) },
      include: { profile: { include: { user: { select: { email: true } } } } },
    });
    if (!check) throw new NotFoundException("Solicitud no encontrada");
    if (check.status !== "pending") throw new ConflictException("Esta solicitud ya fue revisada");
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.jobIdentityCheck.update({
        where: { id: check.id },
        data: { status: decision, reviewNote: note, reviewedBy: reviewer.id, reviewedAt: now },
      }),
      this.prisma.jobProfile.update({
        where: { id: check.profileId },
        data: { identityStatus: decision, identityVerifiedAt: decision === "verified" ? now : null },
      }),
    ]);
    await this.notify(check.profile.user.email, check.profile.displayName, { kind: "identity", approved: decision === "verified", note });
    return { ok: true };
  }

  async reviewCredential(reviewer: JobUser, id: string, body: any) {
    const { decision, note } = this.decision(body);
    const cred = await this.prisma.jobCredential.findUnique({
      where: { id: String(id) },
      include: { profile: { include: { user: { select: { email: true } } } } },
    });
    if (!cred) throw new NotFoundException("Certificación no encontrada");
    if (cred.status !== "pending") throw new ConflictException("Esta certificación ya fue revisada");
    await this.prisma.jobCredential.update({
      where: { id: cred.id },
      data: { status: decision, reviewNote: note, reviewedBy: reviewer.id, reviewedAt: new Date() },
    });
    await this.notify(cred.profile.user.email, cred.profile.displayName, { kind: "credential", approved: decision === "verified", note, title: cred.title });
    return { ok: true };
  }

  private async notify(to: string, name: string, params: { kind: "identity" | "credential"; approved: boolean; note: string | null; title?: string }) {
    try {
      await this.email.sendJobVerificationResultEmail({ to, name, ...params });
    } catch (err: any) {
      this.logger.warn(`No se pudo enviar el resultado de la verificación: ${err?.message || err}`);
    }
  }
}
