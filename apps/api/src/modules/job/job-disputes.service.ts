import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { JobFinanceService } from "./job-finance.service";
import { JobUser, isJobAdmin } from "./job.service";

function str(value: unknown, max: number) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function longText(value: unknown, max: number) {
  return String(value ?? "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

@Injectable()
export class JobDisputesService {
  private readonly logger = new Logger(JobDisputesService.name);

  constructor(
    private prisma: PrismaService,
    private finance: JobFinanceService,
    private email: EmailService,
  ) {}

  private async requireProfile(userId: string) {
    const profile = await this.prisma.jobProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException("Primero elige si vas a trabajar o a contratar.");
    return profile;
  }

  private async systemMessage(tx: any, contract: { conversationId: string | null; clientId: string }, senderId: string, body: string) {
    if (!contract.conversationId) return;
    await tx.jobMessage.create({ data: { conversationId: contract.conversationId, senderId, kind: "system", body } });
    await tx.jobConversation.update({ where: { id: contract.conversationId }, data: { lastMessageAt: new Date() } });
  }

  async open(user: JobUser, contractId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    const contract = await this.prisma.jobContract.findUnique({
      where: { id: String(contractId) },
      include: {
        client: { select: { displayName: true, user: { select: { email: true } } } },
        freelancer: { select: { displayName: true, user: { select: { email: true } } } },
      },
    });
    if (!contract) throw new NotFoundException("Contrato no encontrado");
    if (contract.clientId !== profile.id && contract.freelancerId !== profile.id) {
      throw new ForbiddenException("Este contrato no es tuyo.");
    }
    if (!["active", "in_delivery"].includes(contract.status)) throw new ConflictException("Solo puedes abrir una disputa en un contrato activo.");
    const existing = await this.prisma.jobDispute.count({ where: { contractId: contract.id, status: "open" } });
    if (existing > 0) throw new ConflictException("Ya hay una disputa abierta en este contrato.");

    const reason = str(body?.reason, 150);
    if (reason.length < 5) throw new BadRequestException("Escribe el motivo de la disputa.");
    const details = longText(body?.details, 4000) || null;
    const milestoneId = body?.milestoneId ? String(body.milestoneId) : null;
    if (!milestoneId) throw new BadRequestException("Elige el hito con dinero en garantía.");
    const milestone = await this.prisma.jobMilestone.findFirst({ where: { id: milestoneId, contractId: contract.id } });
    if (!milestone) throw new NotFoundException("Hito no encontrado");
    if (!["funded", "disputed"].includes(milestone.escrowStatus)) {
      throw new BadRequestException("Ese hito no tiene un pago en garantía.");
    }

    const dispute = await this.prisma.$transaction(async (tx) => {
      const created = await tx.jobDispute.create({
        data: { contractId: contract.id, milestoneId, openedById: profile.id, reason, details, status: "open" },
      });
      if (milestone && milestone.escrowStatus === "funded") {
        await tx.jobMilestone.update({ where: { id: milestone.id }, data: { escrowStatus: "disputed" } });
      }
      await this.systemMessage(tx, contract, profile.id, `Disputa abierta: ${reason}`);
      return created;
    });

    try {
      const other = contract.clientId === profile.id ? contract.freelancer : contract.client;
      if (other.user?.email) {
        await this.email.sendJobDisputeEmail({
          to: other.user.email,
          name: other.displayName,
          title: contract.title,
          contractId: contract.id,
          openedBy: profile.displayName,
          reason,
          kind: "opened",
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar la disputa: ${err?.message || err}`);
    }
    return dispute;
  }

  async forContract(user: JobUser, contractId: string) {
    const profile = await this.requireProfile(user.id);
    const contract = await this.prisma.jobContract.findUnique({ where: { id: String(contractId) }, select: { id: true, clientId: true, freelancerId: true } });
    if (!contract) throw new NotFoundException("Contrato no encontrado");
    if (!isJobAdmin(user) && contract.clientId !== profile.id && contract.freelancerId !== profile.id) {
      throw new ForbiddenException("Este contrato no es tuyo.");
    }
    const rows = await this.prisma.jobDispute.findMany({
      where: { contractId: contract.id },
      orderBy: { createdAt: "desc" },
      include: { milestone: { select: { id: true, title: true } }, openedBy: { select: { id: true, displayName: true, role: true } } },
    });
    return rows;
  }

  async adminList(status?: string) {
    const filter = status && ["open", "resolved_release", "resolved_refund", "cancelled"].includes(status) ? status : undefined;
    const rows = await this.prisma.jobDispute.findMany({
      where: filter ? { status: filter } : undefined,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 200,
      include: {
        contract: {
          select: {
            id: true, title: true, totalAmount: true, currency: true, status: true, conversationId: true,
            client: { select: { displayName: true, user: { select: { email: true } } } },
            freelancer: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
        milestone: {
          select: {
            id: true, title: true, amount: true, escrowStatus: true,
            payments: { orderBy: { createdAt: "desc" }, take: 1, select: { id: true, status: true, provider: true } },
          },
        },
        openedBy: { select: { id: true, displayName: true, role: true } },
      },
    });
    return rows.map((d) => ({
      id: d.id,
      reason: d.reason,
      details: d.details,
      status: d.status,
      resolution: d.resolution,
      createdAt: d.createdAt,
      resolvedAt: d.resolvedAt,
      openedBy: d.openedBy,
      milestone: d.milestone
        ? {
            id: d.milestone.id,
            title: d.milestone.title,
            amount: Number(d.milestone.amount),
            escrowStatus: d.milestone.escrowStatus,
            paymentId: d.milestone.payments?.[0]?.id || null,
            paymentStatus: d.milestone.payments?.[0]?.status || null,
          }
        : null,
      contract: {
        id: d.contract.id,
        title: d.contract.title,
        status: d.contract.status,
        totalAmount: Number(d.contract.totalAmount),
        currency: d.contract.currency,
        conversationId: d.contract.conversationId,
        client: { displayName: d.contract.client.displayName, email: d.contract.client.user?.email || null },
        freelancer: { displayName: d.contract.freelancer.displayName, email: d.contract.freelancer.user?.email || null },
      },
    }));
  }

  async adminResolve(adminUser: JobUser, id: string, body: any) {
    const action = String(body?.action || "");
    if (action !== "release" && action !== "refund") throw new BadRequestException("Elige liberar el pago o reembolsar al cliente.");
    const dispute = await this.prisma.jobDispute.findUnique({
      where: { id: String(id) },
      include: {
        contract: {
          select: {
            id: true, title: true, clientId: true, freelancerId: true, conversationId: true,
            client: { select: { displayName: true, user: { select: { email: true } } } },
            freelancer: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
        milestone: { select: { id: true, title: true, escrowStatus: true } },
      },
    });
    if (!dispute) throw new NotFoundException("Disputa no encontrada");
    if (dispute.status !== "open") throw new ConflictException("Esta disputa ya fue resuelta.");
    if (!dispute.milestone) throw new BadRequestException("La disputa debe estar asociada a un hito con dinero en garantía.");

    const note = longText(body?.resolution, 4000) || null;
    if (!note) throw new BadRequestException("Escribe la decisión para las partes.");

    if (action === "release") {
      await this.finance.releaseMilestoneInternal(dispute.milestone.id, { actorId: dispute.contract.clientId });
    } else {
      await this.finance.refundMilestoneInternal(dispute.milestone.id, { actorId: dispute.contract.clientId, reason: note });
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.jobDispute.update({
        where: { id: dispute.id },
        data: {
          status: action === "release" ? "resolved_release" : "resolved_refund",
          resolution: note,
          resolvedById: adminUser.id,
          resolvedAt: now,
        },
      });
      await this.systemMessage(
        tx,
        dispute.contract,
        dispute.contract.clientId,
        action === "release"
          ? `Disputa resuelta: se libera el pago al freelancer. ${note}`
          : `Disputa resuelta: se reembolsa al cliente. ${note}`,
      );
    });

    for (const person of [dispute.contract.client, dispute.contract.freelancer]) {
      try {
        if (person.user?.email) {
          await this.email.sendJobDisputeEmail({
            to: person.user.email,
            name: person.displayName,
            title: dispute.contract.title,
            contractId: dispute.contract.id,
            openedBy: dispute.contract.client.displayName,
            reason: dispute.reason,
            kind: "resolved",
            resolution: note,
          });
        }
      } catch (err: any) {
        this.logger.warn(`No se pudo avisar la resolución de la disputa: ${err?.message || err}`);
      }
    }
    return { id: dispute.id, status: action === "release" ? "resolved_release" : "resolved_refund" };
  }
}
