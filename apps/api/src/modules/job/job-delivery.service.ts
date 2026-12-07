import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { JobFilesService } from "./job-files.service";
import { JobFinanceService } from "./job-finance.service";
import { JobUser } from "./job.service";
import { jobAutoApproveDays } from "./job-finance-settings";

const MAX_ATTACHMENTS = 5;
const AUTO_APPROVE_SWEEP_MS = 10 * 60 * 1000;

function str(value: unknown, max: number) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function longText(value: unknown, max: number) {
  return String(value ?? "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

@Injectable()
export class JobDeliveryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobDeliveryService.name);
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private prisma: PrismaService,
    private files: JobFilesService,
    private finance: JobFinanceService,
    private email: EmailService,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === "test") return;
    this.processAutoApprovals().catch((err) => this.logger.warn(`Aprobación automática inicial falló: ${err?.message || err}`));
    this.timer = setInterval(() => {
      this.processAutoApprovals().catch((err) => this.logger.warn(`Aprobación automática falló: ${err?.message || err}`));
    }, AUTO_APPROVE_SWEEP_MS);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async requireProfile(userId: string) {
    const profile = await this.prisma.jobProfile.findUnique({
      where: { userId },
      include: { user: { select: { email: true } } },
    });
    if (!profile) throw new NotFoundException("Primero elige si vas a trabajar o a contratar.");
    return profile;
  }

  private async hasOpenDispute(contractId: string, milestoneId: string) {
    const count = await this.prisma.jobDispute.count({
      where: { status: "open", OR: [{ milestoneId }, { contractId, milestoneId: null }] },
    });
    return count > 0;
  }

  private deliveryOut(d: any) {
    return {
      id: d.id,
      milestoneId: d.milestoneId,
      contractId: d.contractId,
      message: d.message,
      status: d.status,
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
    };
  }

  private async systemMessage(tx: any, contract: { conversationId: string | null; clientId: string }, senderId: string, body: string) {
    if (!contract.conversationId) return;
    await tx.jobMessage.create({ data: { conversationId: contract.conversationId, senderId, kind: "system", body } });
    await tx.jobConversation.update({ where: { id: contract.conversationId }, data: { lastMessageAt: new Date() } });
  }

  async submit(user: JobUser, milestoneId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "freelancer") throw new ForbiddenException("Solo el freelancer puede entregar un hito.");
    const milestone = await this.prisma.jobMilestone.findUnique({
      where: { id: String(milestoneId) },
      include: {
        contract: {
          select: {
            id: true, clientId: true, freelancerId: true, conversationId: true, title: true, status: true, currency: true,
            client: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
      },
    });
    if (!milestone) throw new NotFoundException("Hito no encontrado");
    if (milestone.contract.freelancerId !== profile.id) throw new ForbiddenException("Este hito no es tuyo.");
    if (!["active", "in_delivery"].includes(milestone.contract.status)) throw new ConflictException("El contrato debe estar activo.");
    if (milestone.escrowStatus !== "funded") throw new ConflictException("El cliente todavía no depositó el pago de este hito.");
    if (await this.hasOpenDispute(milestone.contract.id, milestone.id)) throw new ConflictException("Hay una disputa abierta en este hito.");
    const pendingDelivery = await this.prisma.jobDelivery.count({ where: { milestoneId: milestone.id, status: "submitted" } });
    if (pendingDelivery > 0) throw new ConflictException("Ya hay una entrega en revisión para este hito.");

    const message = longText(body?.message, 4000) || null;
    const rawIds: string[] = Array.isArray(body?.attachmentIds) ? body.attachmentIds.map((x: unknown) => String(x)) : [];
    const ids = Array.from(new Set(rawIds.filter(Boolean))).slice(0, MAX_ATTACHMENTS);
    let attachments: Array<{ fileId: string; name: string | null }> = [];
    if (ids.length) {
      await this.files.assertOwned(user.id, "delivery", ids);
      const files = await this.prisma.jobFile.findMany({ where: { id: { in: ids } }, select: { id: true, originalName: true } });
      attachments = files.map((f) => ({ fileId: f.id, name: f.originalName || "adjunto" }));
    }
    if (!message && !attachments.length) throw new BadRequestException("Adjunta los archivos o explica la entrega.");

    const autoApproveAt = new Date(Date.now() + jobAutoApproveDays() * 24 * 60 * 60 * 1000);
    const delivery = await this.prisma.$transaction(async (tx) => {
      const created = await tx.jobDelivery.create({
        data: {
          milestoneId: milestone.id,
          contractId: milestone.contract.id,
          freelancerId: profile.id,
          message,
          status: "submitted",
          autoApproveAt,
          attachments: attachments.length ? { create: attachments } : undefined,
        },
        include: { attachments: { include: { file: { select: { size: true, mimeType: true } } } } },
      });
      await tx.jobMilestone.update({ where: { id: milestone.id }, data: { status: "in_delivery" } });
      if (milestone.contract.status === "active") {
        await tx.jobContract.update({ where: { id: milestone.contract.id }, data: { status: "in_delivery" } });
      }
      await this.systemMessage(
        tx,
        milestone.contract,
        profile.id,
        `Entrega del hito "${milestone.title}" enviada. El cliente tiene ${jobAutoApproveDays()} días para revisarla.`,
      );
      return created;
    });

    try {
      const email = milestone.contract.client.user?.email;
      if (email) {
        await this.email.sendJobDeliveryEmail({
          to: email,
          name: milestone.contract.client.displayName,
          kind: "submitted",
          title: milestone.contract.title,
          milestone: milestone.title,
          contractId: milestone.contract.id,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar la entrega: ${err?.message || err}`);
    }
    return this.deliveryOut(delivery);
  }

  async list(user: JobUser, milestoneId: string) {
    const profile = await this.requireProfile(user.id);
    const milestone = await this.prisma.jobMilestone.findUnique({
      where: { id: String(milestoneId) },
      select: { id: true, contract: { select: { clientId: true, freelancerId: true } } },
    });
    if (!milestone) throw new NotFoundException("Hito no encontrado");
    if (milestone.contract.clientId !== profile.id && milestone.contract.freelancerId !== profile.id) {
      throw new ForbiddenException("Este hito no es tuyo.");
    }
    const rows = await this.prisma.jobDelivery.findMany({
      where: { milestoneId: milestone.id },
      orderBy: { createdAt: "desc" },
      include: { attachments: { include: { file: { select: { size: true, mimeType: true } } } } },
    });
    return rows.map((d) => this.deliveryOut(d));
  }

  private async approveInternal(delivery: any, auto: boolean) {
    const milestone = await this.prisma.jobMilestone.findUnique({
      where: { id: delivery.milestoneId },
      include: {
        contract: {
          select: {
            id: true, clientId: true, freelancerId: true, conversationId: true, title: true, currency: true,
            client: { select: { displayName: true, user: { select: { email: true } } } },
            freelancer: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
      },
    });
    if (!milestone) throw new NotFoundException("Hito no encontrado");
    if (delivery.status !== "submitted") return { already: true };
    if (milestone.escrowStatus !== "funded") throw new ConflictException("El hito no tiene dinero en garantía.");
    if (await this.hasOpenDispute(milestone.contract.id, milestone.id)) throw new ConflictException("Hay una disputa abierta en este hito.");

    const result = await this.finance.releaseMilestoneInternal(milestone.id, { actorId: milestone.contract.clientId });
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.jobDelivery.update({
        where: { id: delivery.id },
        data: { status: auto ? "auto_approved" : "approved", reviewedAt: now, autoApproveAt: null },
      });
      await tx.jobMilestone.update({ where: { id: milestone.id }, data: { status: "completed" } });
      await this.systemMessage(
        tx,
        milestone.contract,
        milestone.contract.clientId,
        auto ? "Entrega aprobada automáticamente por vencimiento del plazo." : "Entrega aprobada por el cliente.",
      );
    });

    try {
      const email = milestone.contract.freelancer.user?.email;
      if (email) {
        await this.email.sendJobDeliveryEmail({
          to: email,
          name: milestone.contract.freelancer.displayName,
          kind: auto ? "auto_approved" : "approved",
          title: milestone.contract.title,
          milestone: milestone.title,
          contractId: milestone.contract.id,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar la aprobación: ${err?.message || err}`);
    }
    return result;
  }

  async approve(user: JobUser, deliveryId: string) {
    const profile = await this.requireProfile(user.id);
    const delivery = await this.prisma.jobDelivery.findUnique({ where: { id: String(deliveryId) } });
    if (!delivery) throw new NotFoundException("Entrega no encontrada");
    const contract = await this.prisma.jobContract.findUnique({ where: { id: delivery.contractId }, select: { clientId: true, freelancerId: true } });
    if (!contract) throw new NotFoundException("Contrato no encontrado");
    if (contract.clientId !== profile.id) throw new ForbiddenException("Solo el cliente puede aprobar la entrega.");
    if (delivery.status === "approved" || delivery.status === "auto_approved") return { processed: true, action: "already_processed" };
    return this.approveInternal(delivery, false);
  }

  async requestChanges(user: JobUser, deliveryId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    const delivery = await this.prisma.jobDelivery.findUnique({
      where: { id: String(deliveryId) },
      include: {
        contract: {
          select: { id: true, clientId: true, freelancerId: true, conversationId: true, title: true, freelancer: { select: { displayName: true, user: { select: { email: true } } } } },
        },
      },
    });
    if (!delivery) throw new NotFoundException("Entrega no encontrada");
    if (delivery.contract.clientId !== profile.id) throw new ForbiddenException("Solo el cliente puede pedir cambios.");
    if (delivery.status !== "submitted") throw new ConflictException("Esta entrega ya fue revisada.");
    const note = longText(body?.message, 2000);
    if (!note) throw new BadRequestException("Escribe qué cambios necesitas.");

    await this.prisma.$transaction(async (tx) => {
      await tx.jobDelivery.update({
        where: { id: delivery.id },
        data: { status: "changes_requested", clientNote: note, reviewedAt: new Date(), autoApproveAt: null },
      });
      await tx.jobMilestone.update({ where: { id: delivery.milestoneId }, data: { status: "pending" } });
      await this.systemMessage(tx, delivery.contract, profile.id, `El cliente pidió cambios en la entrega: ${note}`);
    });

    try {
      const email = delivery.contract.freelancer.user?.email;
      if (email) {
        await this.email.sendJobDeliveryEmail({
          to: email,
          name: delivery.contract.freelancer.displayName,
          kind: "changes",
          title: delivery.contract.title,
          milestone: "",
          contractId: delivery.contract.id,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar el pedido de cambios: ${err?.message || err}`);
    }
    return { ok: true };
  }

  async processAutoApprovals() {
    const due = await this.prisma.jobDelivery.findMany({
      where: { status: "submitted", autoApproveAt: { lte: new Date() } },
      orderBy: { autoApproveAt: "asc" },
      take: 100,
    });
    let processed = 0;
    for (const delivery of due) {
      try {
        const result = await this.approveInternal(delivery, true);
        if (!result.already) processed += 1;
      } catch (err: any) {
        this.logger.warn(`Aprobación automática de ${delivery.id} falló: ${err?.message || err}`);
      }
    }
    return processed;
  }
}
