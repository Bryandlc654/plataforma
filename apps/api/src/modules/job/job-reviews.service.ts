import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { JobUser, isJobAdmin } from "./job.service";

function longText(value: unknown, max: number) {
  return String(value ?? "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

@Injectable()
export class JobReviewsService {
  private readonly logger = new Logger(JobReviewsService.name);

  constructor(
    private prisma: PrismaService,
    private email: EmailService,
  ) {}

  private async requireProfile(userId: string) {
    const profile = await this.prisma.jobProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException("Primero elige si vas a trabajar o a contratar.");
    return profile;
  }

  async create(user: JobUser, contractId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    const contract = await this.prisma.jobContract.findUnique({
      where: { id: String(contractId) },
      include: {
        client: { select: { id: true, displayName: true, user: { select: { email: true } } } },
        freelancer: { select: { id: true, displayName: true, user: { select: { email: true } } } },
      },
    });
    if (!contract) throw new NotFoundException("Contrato no encontrado");
    if (contract.clientId !== profile.id && contract.freelancerId !== profile.id) {
      throw new ForbiddenException("Este contrato no es tuyo.");
    }
    if (contract.status !== "completed") throw new ConflictException("Solo puedes calificar un contrato completado.");
    const rating = Number(body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new BadRequestException("La calificación debe ser de 1 a 5 estrellas.");
    const comment = longText(body?.comment, 2000) || null;
    const toId = contract.clientId === profile.id ? contract.freelancerId : contract.clientId;

    const existing = await this.prisma.jobReview.findUnique({ where: { contractId_fromId: { contractId: contract.id, fromId: profile.id } } });
    if (existing) throw new ConflictException("Ya dejaste una reseña para este contrato.");

    let review;
    try {
      review = await this.prisma.jobReview.create({
        data: { contractId: contract.id, fromId: profile.id, toId, rating, comment },
      });
    } catch (err: any) {
      if (err?.code === "P2002") throw new ConflictException("Ya dejaste una reseña para este contrato.");
      throw err;
    }

    if (contract.conversationId) {
      await this.prisma.$transaction(async (tx) => {
        await tx.jobMessage.create({
          data: { conversationId: contract.conversationId!, senderId: profile.id, kind: "system", body: `Reseña dejada: ${rating} de 5 estrellas.` },
        });
        await tx.jobConversation.update({ where: { id: contract.conversationId! }, data: { lastMessageAt: new Date() } });
      }).catch(() => undefined);
    }

    try {
      const other = contract.clientId === profile.id ? contract.freelancer : contract.client;
      if (other.user?.email) {
        await this.email.sendJobReviewEmail({ to: other.user.email, name: other.displayName, fromName: profile.displayName, rating, contractId: contract.id });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar la reseña: ${err?.message || err}`);
    }
    return { ...review, mine: true };
  }

  async forContract(user: JobUser, contractId: string) {
    const profile = await this.requireProfile(user.id);
    const contract = await this.prisma.jobContract.findUnique({ where: { id: String(contractId) }, select: { id: true, clientId: true, freelancerId: true } });
    if (!contract) throw new NotFoundException("Contrato no encontrado");
    if (!isJobAdmin(user) && contract.clientId !== profile.id && contract.freelancerId !== profile.id) {
      throw new ForbiddenException("Este contrato no es tuyo.");
    }
    const rows = await this.prisma.jobReview.findMany({
      where: { contractId: contract.id },
      orderBy: { createdAt: "desc" },
      include: { from: { select: { id: true, displayName: true, avatarUrl: true, publicSlug: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      mine: r.fromId === profile.id,
      from: r.from,
    }));
  }

  async ratingsFor(profileIds: string[]) {
    const ids = Array.from(new Set(profileIds.filter(Boolean)));
    if (!ids.length) return new Map<string, { average: number; count: number }>();
    const rows = await this.prisma.jobReview.groupBy({
      by: ["toId"],
      where: { toId: { in: ids } },
      _avg: { rating: true },
      _count: { _all: true },
    });
    return new Map(
      rows.map((r) => [
        r.toId,
        {
          average: r._avg.rating ? Math.round(Number(r._avg.rating) * 10) / 10 : 0,
          count: r._count._all || 0,
        },
      ]),
    );
  }

  async summary(profileId: string) {
    const agg = await this.prisma.jobReview.aggregate({
      where: { toId: profileId },
      _avg: { rating: true },
      _count: { _all: true },
    });
    return {
      average: agg._avg.rating ? Math.round(Number(agg._avg.rating) * 10) / 10 : 0,
      count: agg._count._all || 0,
    };
  }

  async recentFor(profileId: string, limit = 6) {
    const rows = await this.prisma.jobReview.findMany({
      where: { toId: profileId },
      orderBy: { createdAt: "desc" },
      take: Math.min(20, Math.max(1, limit)),
      include: { from: { select: { displayName: true, publicSlug: true, avatarUrl: true } } },
    });
    return rows.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, createdAt: r.createdAt, from: r.from }));
  }
}
