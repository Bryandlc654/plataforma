import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { JobUser, isJobAdmin } from "./job.service";
import { buildContractPdf } from "./job-contract-pdf";

const MAX_MILESTONES = 20;

function str(value: unknown, max: number): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function longText(value: unknown, max: number): string {
  return String(value ?? "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

function dateOrNull(value: unknown, field: string): Date | null {
  if (value === undefined || value === null || value === "") return null;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) throw new BadRequestException(`La fecha de ${field} no es válida`);
  return d;
}

const num = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));

interface MilestoneInput {
  title: string;
  amount: number;
  dueDate: Date | null;
  sortOrder: number;
}

@Injectable()
export class JobContractsService {
  private readonly logger = new Logger(JobContractsService.name);

  constructor(
    private prisma: PrismaService,
    private email: EmailService,
  ) {}

  private async requireProfile(userId: string) {
    const profile = await this.prisma.jobProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException("Primero elige si vas a trabajar o a contratar.");
    return profile;
  }

  private participantSelect() {
    return {
      id: true,
      role: true,
      displayName: true,
      headline: true,
      companyName: true,
      avatarUrl: true,
      publicSlug: true,
      identityStatus: true,
      user: { select: { email: true } },
    };
  }

  private profileSummary(p: any) {
    return {
      id: p.id,
      role: p.role,
      displayName: p.displayName,
      headline: p.headline,
      companyName: p.companyName,
      avatarUrl: p.avatarUrl,
      publicSlug: p.publicSlug,
      identityVerified: p.identityStatus === "verified",
    };
  }

  private includeContract() {
    return {
      client: { select: this.participantSelect() },
      freelancer: { select: this.participantSelect() },
      createdBy: { select: { id: true, displayName: true, role: true } },
      project: { select: { id: true, title: true } },
      conversation: { select: { id: true } },
      milestones: {
        orderBy: { sortOrder: "asc" as const },
        include: {
          payments: {
            orderBy: { createdAt: "desc" as const },
            select: { id: true, provider: true, status: true, amount: true, currency: true, createdAt: true, paidAt: true },
          },
          deliveries: {
            orderBy: { createdAt: "desc" as const },
            include: { attachments: { include: { file: { select: { size: true, mimeType: true } } } } },
          },
        },
      },
      versions: { orderBy: { version: "desc" as const }, select: { id: true, version: true, createdAt: true } },
      reviews: { orderBy: { createdAt: "desc" as const }, include: { from: { select: { id: true, displayName: true } } } },
      disputes: { orderBy: { createdAt: "desc" as const } },
    };
  }

  private contractOut(contract: any, profileId: string) {
    const myRole = contract.clientId === profileId ? "client" : "freelancer";
    const other = myRole === "client" ? contract.freelancer : contract.client;
    const myAcceptedAt = myRole === "client" ? contract.clientAcceptedAt : contract.freelancerAcceptedAt;
    const myAcceptedVersion = myRole === "client" ? contract.clientAcceptedVersion : contract.freelancerAcceptedVersion;
    const otherAcceptedAt = myRole === "client" ? contract.freelancerAcceptedAt : contract.clientAcceptedAt;
    const otherAcceptedVersion = myRole === "client" ? contract.freelancerAcceptedVersion : contract.clientAcceptedVersion;
    return {
      id: contract.id,
      title: contract.title,
      scope: contract.scope,
      terms: contract.terms,
      totalAmount: num(contract.totalAmount),
      currency: contract.currency,
      status: contract.status,
      version: contract.version,
      myRole,
      other: this.profileSummary(other),
      createdBy: contract.createdBy,
      project: contract.project,
      conversationId: contract.conversation?.id || contract.conversationId,
      milestones: (contract.milestones || []).map((m: any) => ({
        id: m.id,
        title: m.title,
        amount: num(m.amount),
        dueDate: m.dueDate,
        sortOrder: m.sortOrder,
        status: m.status,
        escrowStatus: m.escrowStatus || "unfunded",
        fundedAt: m.fundedAt || null,
        releasedAt: m.releasedAt || null,
        platformFee: num(m.platformFee),
        netAmount: num(m.netAmount),
        payments: (m.payments || []).map((p: any) => ({
          id: p.id,
          provider: p.provider,
          status: p.status,
          amount: num(p.amount),
          currency: p.currency,
          createdAt: p.createdAt,
          paidAt: p.paidAt,
        })),
        deliveries: (m.deliveries || []).map((d: any) => ({
          id: d.id,
          status: d.status,
          message: d.message,
          submittedAt: d.submittedAt,
          reviewedAt: d.reviewedAt,
          autoApproveAt: d.autoApproveAt,
          clientNote: d.clientNote,
          attachments: (d.attachments || []).map((a: any) => ({
            id: a.id,
            fileId: a.fileId,
            name: a.name,
            size: a.file?.size ?? null,
            mimeType: a.file?.mimeType ?? null,
          })),
        })),
      })),
      reviews: (contract.reviews || []).map((r: any) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
        mine: r.fromId === profileId,
        from: r.from ? { id: r.from.id, displayName: r.from.displayName } : null,
      })),
      disputes: (contract.disputes || []).map((d: any) => ({
        id: d.id,
        milestoneId: d.milestoneId,
        status: d.status,
        reason: d.reason,
        details: d.details,
        resolution: d.resolution,
        openedById: d.openedById,
        resolvedAt: d.resolvedAt,
        createdAt: d.createdAt,
      })),
      myAcceptedAt,
      myAcceptedVersion,
      otherAcceptedAt,
      otherAcceptedVersion,
      canAccept: contract.status === "sent" && myAcceptedVersion !== contract.version,
      activatedAt: contract.activatedAt,
      completedAt: contract.completedAt,
      cancelledAt: contract.cancelledAt,
      cancelReason: contract.cancelReason,
      createdAt: contract.createdAt,
      updatedAt: contract.updatedAt,
      versions: contract.versions || [],
    };
  }

  private async getContract(user: JobUser, id: string) {
    const profile = await this.requireProfile(user.id);
    const contract = await this.prisma.jobContract.findUnique({
      where: { id: String(id) },
      include: this.includeContract(),
    });
    if (!contract) throw new NotFoundException("Contrato no encontrado");
    if (contract.clientId !== profile.id && contract.freelancerId !== profile.id) {
      throw new ForbiddenException("Este contrato no es tuyo.");
    }
    return { profile, contract };
  }

  /** Lectura: el equipo de Klibix puede revisar un contrato sin ser participante. */
  private async getContractForRead(user: JobUser, id: string) {
    const contract = await this.prisma.jobContract.findUnique({
      where: { id: String(id) },
      include: this.includeContract(),
    });
    if (!contract) throw new NotFoundException("Contrato no encontrado");
    const admin = isJobAdmin(user);
    const profile = await this.prisma.jobProfile.findUnique({ where: { userId: user.id } });
    if (!admin && (!profile || (contract.clientId !== profile.id && contract.freelancerId !== profile.id))) {
      throw new ForbiddenException("Este contrato no es tuyo.");
    }
    return {
      profile: profile || ({ id: contract.clientId, role: "client" } as any),
      contract,
      admin,
    };
  }

  private parseMilestones(value: unknown, totalAmount: number): MilestoneInput[] {
    if (!Array.isArray(value) || value.length === 0) throw new BadRequestException("Agrega al menos un hito con monto y fecha.");
    if (value.length > MAX_MILESTONES) throw new BadRequestException(`Puedes agregar hasta ${MAX_MILESTONES} hitos.`);
    const out: MilestoneInput[] = [];
    value.forEach((item: any, index: number) => {
      const title = str(item?.title, 120);
      if (title.length < 2) throw new BadRequestException(`El hito ${index + 1} necesita un título.`);
      const amount = Number(item?.amount);
      if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) {
        throw new BadRequestException(`El monto del hito ${index + 1} no es válido.`);
      }
      const dueDate = dateOrNull(item?.dueDate, `entrega del hito ${index + 1}`);
      out.push({ title, amount, dueDate, sortOrder: index });
    });
    const sum = out.reduce((acc, m) => acc + m.amount, 0);
    if (Math.abs(sum - totalAmount) > 0.01) {
      throw new BadRequestException("La suma de los hitos debe ser igual al monto total del contrato.");
    }
    return out;
  }

  private snapshot(contract: any) {
    return {
      title: contract.title,
      scope: contract.scope,
      terms: contract.terms,
      totalAmount: num(contract.totalAmount),
      currency: contract.currency,
      status: contract.status,
      version: contract.version,
      milestones: (contract.milestones || []).map((m: any) => ({
        title: m.title,
        amount: num(m.amount),
        dueDate: m.dueDate,
        status: m.status,
        sortOrder: m.sortOrder,
      })),
    };
  }

  private async systemMessage(tx: any, conversationId: string | null | undefined, senderId: string, body: string) {
    if (!conversationId) return;
    await tx.jobMessage.create({ data: { conversationId, senderId, kind: "system", body } });
    await tx.jobConversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } });
  }

  async list(user: JobUser) {
    const profile = await this.requireProfile(user.id);
    const rows = await this.prisma.jobContract.findMany({
      where: { OR: [{ clientId: profile.id }, { freelancerId: profile.id }] },
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        client: { select: this.participantSelect() },
        freelancer: { select: this.participantSelect() },
        project: { select: { id: true, title: true } },
        _count: { select: { milestones: true } },
      },
    });
    return rows.map((c) => {
      const out = this.contractOut({ ...c, milestones: [], versions: [] }, profile.id);
      return { ...out, milestonesCount: c._count.milestones };
    });
  }

  async detail(user: JobUser, id: string) {
    const { profile, contract, admin } = await this.getContractForRead(user, id);
    return { ...this.contractOut(contract, profile.id), viewerIsAdmin: admin };
  }

  async create(user: JobUser, body: any) {
    const profile = await this.requireProfile(user.id);
    const conversationId = body?.conversationId ? String(body.conversationId) : null;
    if (!conversationId) throw new BadRequestException("El contrato debe crearse desde una conversación.");
    const conversation = await this.prisma.jobConversation.findUnique({
      where: { id: conversationId },
      select: { id: true, clientId: true, freelancerId: true, projectId: true },
    });
    if (!conversation) throw new NotFoundException("Conversación no encontrada");
    if (conversation.clientId !== profile.id && conversation.freelancerId !== profile.id) {
      throw new ForbiddenException("Esta conversación no es tuya.");
    }

    const title = str(body?.title, 150);
    if (title.length < 5) throw new BadRequestException("Escribe un título de al menos 5 caracteres");
    const scope = longText(body?.scope, 8000);
    if (scope.length < 30) throw new BadRequestException("Describe el alcance en al menos 30 caracteres");
    const terms = longText(body?.terms, 8000) || null;
    const totalAmount = Number(body?.totalAmount);
    if (!Number.isFinite(totalAmount) || totalAmount < 1 || totalAmount > 1_000_000) {
      throw new BadRequestException("El monto total debe estar entre 1 y 1.000.000");
    }
    const milestones = this.parseMilestones(body?.milestones, totalAmount);

    const contractId = await this.prisma.$transaction(async (tx) => {
      const created = await tx.jobContract.create({
        data: {
          conversationId: conversation.id,
          projectId: conversation.projectId,
          clientId: conversation.clientId,
          freelancerId: conversation.freelancerId,
          title,
          scope,
          terms,
          totalAmount,
          currency: "USD",
          status: "draft",
          version: 1,
          createdById: profile.id,
          milestones: { create: milestones },
        },
        include: this.includeContract(),
      });
      await tx.jobContractVersion.create({
        data: {
          contractId: created.id,
          version: created.version,
          snapshot: this.snapshot(created) as any,
          createdById: profile.id,
        },
      });
      await this.systemMessage(tx, conversation.id, profile.id, `Contrato creado (borrador): ${title}`);
      return created.id;
    });

    return this.detail(user, contractId);
  }

  async update(user: JobUser, id: string, body: any) {
    const { profile, contract } = await this.getContract(user, id);
    if (!["draft", "sent"].includes(contract.status)) {
      throw new ForbiddenException("Este contrato ya no se puede editar.");
    }

    const title = body?.title !== undefined ? str(body.title, 150) : contract.title;
    if (title.length < 5) throw new BadRequestException("Escribe un título de al menos 5 caracteres");
    const scope = body?.scope !== undefined ? longText(body.scope, 8000) : contract.scope;
    if (scope.length < 30) throw new BadRequestException("Describe el alcance en al menos 30 caracteres");
    const terms = body?.terms !== undefined ? longText(body.terms, 8000) || null : contract.terms;
    const totalAmount = body?.totalAmount !== undefined ? Number(body.totalAmount) : Number(contract.totalAmount);
    if (!Number.isFinite(totalAmount) || totalAmount < 1 || totalAmount > 1_000_000) {
      throw new BadRequestException("El monto total debe estar entre 1 y 1.000.000");
    }
    const milestones = this.parseMilestones(
      body?.milestones !== undefined ? body.milestones : contract.milestones,
      totalAmount,
    );
    const version = contract.version + 1;

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.jobContract.update({
        where: { id: contract.id },
        data: {
          title,
          scope,
          terms,
          totalAmount,
          version,
          status: "draft",
          clientAcceptedAt: null,
          clientAcceptedVersion: null,
          freelancerAcceptedAt: null,
          freelancerAcceptedVersion: null,
          activatedAt: null,
        },
        include: this.includeContract(),
      });
      await tx.jobMilestone.deleteMany({ where: { contractId: contract.id } });
      await tx.jobMilestone.createMany({ data: milestones.map((m) => ({ ...m, contractId: contract.id })) });
      await tx.jobContractVersion.create({
        data: {
          contractId: contract.id,
          version,
          snapshot: {
            ...this.snapshot(updated),
            milestones: milestones.map((m) => ({
              title: m.title,
              amount: m.amount,
              dueDate: m.dueDate,
              status: "pending",
              sortOrder: m.sortOrder,
            })),
            version,
            status: "draft",
          } as any,
          createdById: profile.id,
        },
      });
      await this.systemMessage(tx, contract.conversation?.id, profile.id, `Contrato actualizado (versión ${version}): ${title}`);
    });

    return this.detail(user, contract.id);
  }

  async send(user: JobUser, id: string) {
    const { profile, contract } = await this.getContract(user, id);
    if (contract.status !== "draft") throw new ConflictException("Solo puedes enviar un contrato en borrador.");
    const updated = await this.prisma.jobContract.update({
      where: { id: contract.id },
      data: { status: "sent" },
      include: this.includeContract(),
    });
    await this.prisma.$transaction(async (tx) => {
      await this.systemMessage(tx, contract.conversation?.id, profile.id, `Contrato enviado para revisión (versión ${contract.version}): ${contract.title}`);
    });
    const other = contract.clientId === profile.id ? updated.freelancer : updated.client;
    await this.notify(other, updated, "sent");
    return this.detail(user, contract.id);
  }

  async accept(user: JobUser, id: string) {
    const { profile, contract } = await this.getContract(user, id);
    if (contract.status !== "sent") throw new ConflictException("Este contrato no está pendiente de aceptación.");
    const isClient = contract.clientId === profile.id;
    const acceptedVersion = isClient ? contract.clientAcceptedVersion : contract.freelancerAcceptedVersion;
    if (acceptedVersion === contract.version) throw new ConflictException("Ya aceptaste esta versión del contrato.");

    const now = new Date();
    const clientAccepted = isClient || contract.clientAcceptedVersion === contract.version;
    const freelancerAccepted = !isClient || contract.freelancerAcceptedVersion === contract.version;
    const bothAccepted = clientAccepted && freelancerAccepted;

    const updated = await this.prisma.jobContract.update({
      where: { id: contract.id },
      data: {
        ...(isClient
          ? { clientAcceptedAt: now, clientAcceptedVersion: contract.version }
          : { freelancerAcceptedAt: now, freelancerAcceptedVersion: contract.version }),
        ...(bothAccepted ? { status: "active", activatedAt: now } : {}),
      },
      include: this.includeContract(),
    });

    await this.prisma.$transaction(async (tx) => {
      await this.systemMessage(
        tx,
        contract.conversation?.id,
        profile.id,
        bothAccepted ? "Contrato activo: ambas partes aceptaron." : "Una parte aceptó el contrato. Falta la otra aceptación.",
      );
    });

    const other = contract.clientId === profile.id ? updated.freelancer : updated.client;
    await this.notify(other, updated, bothAccepted ? "active" : "accepted");
    return this.detail(user, contract.id);
  }

  async cancel(user: JobUser, id: string, body: any) {
    const { profile, contract } = await this.getContract(user, id);
    if (["completed", "cancelled"].includes(contract.status)) throw new ConflictException("Este contrato ya está cerrado.");
    const reason = longText(body?.reason, 1000) || null;
    const updated = await this.prisma.jobContract.update({
      where: { id: contract.id },
      data: { status: "cancelled", cancelledAt: new Date(), cancelReason: reason },
      include: this.includeContract(),
    });
    await this.prisma.$transaction(async (tx) => {
      await this.systemMessage(tx, contract.conversation?.id, profile.id, "Contrato cancelado." + (reason ? ` Motivo: ${reason}` : ""));
    });
    const other = contract.clientId === profile.id ? updated.freelancer : updated.client;
    await this.notify(other, updated, "cancelled");
    return this.detail(user, contract.id);
  }

  async setStatus(user: JobUser, id: string, body: any) {
    const { profile, contract } = await this.getContract(user, id);
    const status = String(body?.status || "");
    if (!["in_delivery", "completed"].includes(status)) throw new BadRequestException("Estado no válido");
    if (!["active", "in_delivery"].includes(contract.status)) throw new ConflictException("El contrato debe estar activo.");
    const updated = await this.prisma.jobContract.update({
      where: { id: contract.id },
      data: { status, ...(status === "completed" ? { completedAt: new Date() } : {}) },
      include: this.includeContract(),
    });
    await this.prisma.$transaction(async (tx) => {
      await this.systemMessage(
        tx,
        contract.conversation?.id,
        profile.id,
        status === "completed" ? "Contrato completado." : "El contrato pasó a entrega.",
      );
    });
    const other = contract.clientId === profile.id ? updated.freelancer : updated.client;
    await this.notify(other, updated, "accepted");
    return this.detail(user, contract.id);
  }

  private async notify(other: any, contract: any, kind: "sent" | "active" | "accepted" | "cancelled") {
    try {
      if (other?.user?.email) {
        await this.email.sendJobContractEmail({
          to: other.user.email,
          name: other.displayName,
          kind,
          title: contract.title,
          contractId: contract.id,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar el contrato por correo: ${err?.message || err}`);
    }
  }

  async pdf(user: JobUser, id: string) {
    const { profile, contract } = await this.getContractForRead(user, id);
    const other = contract.clientId === profile.id ? contract.freelancer : contract.client;
    const client = contract.client;
    const freelancer = contract.freelancer;
    const body = buildContractPdf({
      clientName: client.companyName || client.displayName,
      freelancerName: freelancer.displayName,
      contract: {
        ...contract,
        totalAmount: Number(contract.totalAmount),
        clientAcceptedAt: contract.clientAcceptedAt,
        clientAcceptedVersion: contract.clientAcceptedVersion,
        freelancerAcceptedAt: contract.freelancerAcceptedAt,
        freelancerAcceptedVersion: contract.freelancerAcceptedVersion,
        activatedAt: contract.activatedAt,
        cancelledAt: contract.cancelledAt,
        cancelReason: contract.cancelReason,
      },
      milestones: contract.milestones.map((m) => ({
        title: m.title,
        amount: Number(m.amount),
        dueDate: m.dueDate,
        status: m.status,
      })),
    });
    return { body, filename: `contrato-${contract.id.slice(0, 8)}.pdf`, title: contract.title, otherName: other.displayName };
  }
}
