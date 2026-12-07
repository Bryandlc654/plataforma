import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { JobFilesService } from "./job-files.service";
import { assertNoContactData } from "./job-contact-guard";
import { JobUser, isJobAdmin } from "./job.service";

const MAX_MESSAGE = 5000;
const MAX_ATTACHMENTS = 5;

function str(value: unknown, max: number): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function longText(value: unknown, max: number): string {
  return String(value ?? "").replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

function int(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

const num = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));

const money = (amount: unknown, currency: string) => {
  const n = Number(amount || 0);
  return `${currency || "USD"} ${n.toFixed(2)}`;
};

@Injectable()
export class JobChatService {
  private readonly logger = new Logger(JobChatService.name);

  constructor(
    private prisma: PrismaService,
    private files: JobFilesService,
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

  private messageOut(message: any, profileId: string) {
    return {
      id: message.id,
      kind: message.kind,
      body: message.body,
      mine: message.senderId === profileId,
      sender: {
        id: message.sender?.id,
        displayName: message.sender?.displayName || "Klibix",
        role: message.sender?.role,
        avatarUrl: message.sender?.avatarUrl || null,
      },
      readAt: message.readAt,
      createdAt: message.createdAt,
      attachments: (message.attachments || []).map((a: any) => ({
        id: a.id,
        fileId: a.fileId,
        name: a.name,
        size: a.file?.size ?? null,
        mimeType: a.file?.mimeType ?? null,
      })),
      offer: message.offer
        ? {
            id: message.offer.id,
            fromId: message.offer.fromId,
            amount: num(message.offer.amount),
            currency: message.offer.currency,
            deliveryDays: message.offer.deliveryDays,
            note: message.offer.note,
            status: message.offer.status,
          }
        : null,
    };
  }

  private conversationOut(row: any, profileId: string) {
    const other = row.clientId === profileId ? row.freelancer : row.client;
    return {
      id: row.id,
      myRole: row.clientId === profileId ? "client" : "freelancer",
      project: row.project ? { id: row.project.id, title: row.project.title, status: row.project.status } : null,
      other: this.profileSummary(other),
      lastMessageAt: row.lastMessageAt,
      createdAt: row.createdAt,
      unread: row._count?.messages ?? 0,
      lastMessage: row.messages?.[0]
        ? {
            body: row.messages[0].body,
            kind: row.messages[0].kind,
            createdAt: row.messages[0].createdAt,
            mine: row.messages[0].senderId === profileId,
            offer: row.messages[0].offer ? { amount: num(row.messages[0].offer.amount), currency: row.messages[0].offer.currency } : null,
          }
        : null,
    };
  }

  private includeConversation() {
    return {
      client: { select: this.participantSelect() },
      freelancer: { select: this.participantSelect() },
      project: { select: { id: true, title: true, status: true } },
      messages: {
        orderBy: { createdAt: "desc" as const },
        take: 1,
        select: {
          id: true,
          body: true,
          kind: true,
          senderId: true,
          createdAt: true,
          readAt: true,
          offer: { select: { amount: true, currency: true, deliveryDays: true, status: true, fromId: true } },
        },
      },
    };
  }

  async list(user: JobUser) {
    const profile = await this.prisma.jobProfile.findUnique({ where: { userId: user.id } });
    if (!profile) {
      if (isJobAdmin(user)) return [];
      throw new NotFoundException("Primero elige si vas a trabajar o a contratar.");
    }
    const rows = await this.prisma.jobConversation.findMany({
      where: { OR: [{ clientId: profile.id }, { freelancerId: profile.id }] },
      orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
      take: 100,
      include: {
        ...this.includeConversation(),
        _count: { select: { messages: { where: { senderId: { not: profile.id }, readAt: null } } } },
      },
    });
    return rows.map((row) => this.conversationOut(row, profile.id));
  }

  private async conversationRow(id: string) {
    const row = await this.prisma.jobConversation.findUnique({
      where: { id: String(id) },
      include: this.includeConversation(),
    });
    if (!row) throw new NotFoundException("Conversación no encontrada");
    return row;
  }

  private async participantConversation(user: JobUser, id: string) {
    const profile = await this.requireProfile(user.id);
    const conversation = await this.conversationRow(id);
    if (conversation.clientId !== profile.id && conversation.freelancerId !== profile.id) {
      throw new ForbiddenException("Esta conversación no es tuya.");
    }
    return { profile, conversation };
  }

  async detail(user: JobUser, id: string) {
    const admin = isJobAdmin(user);
    const profile = await this.prisma.jobProfile.findUnique({ where: { userId: user.id } });
    const conversation = await this.conversationRow(id);
    if (!admin && (!profile || (conversation.clientId !== profile.id && conversation.freelancerId !== profile.id))) {
      throw new ForbiddenException("Esta conversación no es tuya.");
    }
    const viewerId = profile?.id || conversation.clientId;
    const messages = await this.prisma.jobMessage.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: "asc" },
      take: 200,
      include: {
        sender: { select: { id: true, displayName: true, role: true, avatarUrl: true } },
        attachments: { select: { id: true, fileId: true, name: true, file: { select: { size: true, mimeType: true } } } },
        offer: { select: { id: true, fromId: true, amount: true, currency: true, deliveryDays: true, note: true, status: true } },
      },
    });

    // Marca como leídos los mensajes de la otra persona (solo para participantes).
    if (profile) {
      await this.prisma.jobMessage.updateMany({
        where: { conversationId: conversation.id, senderId: { not: profile.id }, readAt: null },
        data: { readAt: new Date() },
      });
    }

    const contracts = await this.prisma.jobContract.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, status: true, version: true, totalAmount: true, currency: true, createdAt: true },
    });

    const active = await this.hasActiveContract(conversation.id);
    return {
      conversation: this.conversationOut(conversation, viewerId),
      messages: messages.map((m) => this.messageOut(m, viewerId)),
      contracts: contracts.map((c) => ({ ...c, totalAmount: num(c.totalAmount) })),
      hasActiveContract: active,
      viewerIsAdmin: admin,
    };
  }

  async create(user: JobUser, body: any) {
    const profile = await this.requireProfile(user.id);
    const projectId = body?.projectId ? String(body.projectId) : null;
    const freelancerId = body?.freelancerId ? String(body.freelancerId) : null;
    const freelancerSlug = body?.freelancerSlug ? String(body.freelancerSlug) : null;

    let clientId: string;
    let targetFreelancerId: string;
    let finalProjectId: string | null = projectId;

    if (projectId) {
      const project = await this.prisma.jobProject.findUnique({ where: { id: projectId }, select: { id: true, clientId: true, status: true } });
      if (!project) throw new NotFoundException("Proyecto no encontrado");
      if (profile.role === "client") {
        if (project.clientId !== profile.id) throw new ForbiddenException("Este proyecto no es tuyo.");
        const target = await this.findFreelancer(freelancerId, freelancerSlug);
        clientId = profile.id;
        targetFreelancerId = target.id;
      } else if (profile.role === "freelancer") {
        clientId = project.clientId;
        targetFreelancerId = profile.id;
      } else {
        throw new ForbiddenException("No puedes iniciar esta conversación.");
      }
    } else {
      if (profile.role !== "client") throw new ForbiddenException("Solo un cliente puede contactar directamente a un freelancer.");
      const target = await this.findFreelancer(freelancerId, freelancerSlug);
      clientId = profile.id;
      targetFreelancerId = target.id;
      finalProjectId = null;
    }

    if (clientId === targetFreelancerId) throw new BadRequestException("No puedes abrir una conversación contigo mismo.");
    const key = `${clientId}:${targetFreelancerId}:${finalProjectId || "direct"}`;

    let conversation = await this.prisma.jobConversation.findUnique({ where: { key }, include: this.includeConversation() });
    if (!conversation) {
      try {
        conversation = await this.prisma.jobConversation.create({
          data: { key, clientId, freelancerId: targetFreelancerId, projectId: finalProjectId },
          include: this.includeConversation(),
        });
      } catch (err: any) {
        if (err?.code !== "P2002") throw err;
        conversation = await this.prisma.jobConversation.findUnique({ where: { key }, include: this.includeConversation() });
      }
    }
    if (!conversation) throw new ConflictException("No pudimos abrir la conversación.");
    return this.conversationOut(conversation, profile.id);
  }

  private async findFreelancer(id: string | null, slug: string | null) {
    const where: any = { role: "freelancer" };
    if (id) where.id = id;
    else if (slug) {
      where.publicSlug = str(slug, 80);
      where.isPublic = true;
    } else {
      throw new BadRequestException("Elige al freelancer con quien quieres hablar.");
    }
    const profile = await this.prisma.jobProfile.findFirst({ where });
    if (!profile) throw new NotFoundException("Freelancer no encontrado.");
    return profile;
  }

  private async hasActiveContract(conversationId: string) {
    const count = await this.prisma.jobContract.count({
      where: { conversationId, status: { in: ["active", "in_delivery", "completed"] } },
    });
    return count > 0;
  }

  private async assertNoActiveContract(conversationId: string) {
    if (await this.hasActiveContract(conversationId)) {
      throw new ForbiddenException("Esta conversación ya tiene un contrato activo.");
    }
  }

  private async ownedAttachments(userId: string, ids: unknown) {
    const raw = Array.isArray(ids) ? ids.map((x) => String(x)) : [];
    const fileIds = Array.from(new Set(raw.filter(Boolean))).slice(0, MAX_ATTACHMENTS);
    if (!fileIds.length) return [];
    await this.files.assertOwned(userId, "message", fileIds);
    const files = await this.prisma.jobFile.findMany({ where: { id: { in: fileIds } }, select: { id: true, originalName: true } });
    return files.map((f) => ({ fileId: f.id, name: f.originalName || "adjunto" }));
  }

  async sendMessage(user: JobUser, conversationId: string, body: any) {
    const { profile, conversation } = await this.participantConversation(user, conversationId);
    const text = longText(body?.body, MAX_MESSAGE);
    const attachments = await this.ownedAttachments(user.id, body?.attachmentIds);
    if (!text && !attachments.length) throw new BadRequestException("Escribe un mensaje o adjunta un archivo.");
    if (text && !(await this.hasActiveContract(conversation.id))) assertNoContactData(text);

    const message = await this.prisma.jobMessage.create({
      data: {
        conversationId: conversation.id,
        senderId: profile.id,
        kind: "text",
        body: text,
        attachments: attachments.length ? { create: attachments } : undefined,
      },
      include: {
        sender: { select: { id: true, displayName: true, role: true, avatarUrl: true } },
        attachments: { select: { id: true, fileId: true, name: true, file: { select: { size: true, mimeType: true } } } },
        offer: true,
      },
    });
    await this.prisma.jobConversation.update({ where: { id: conversation.id }, data: { lastMessageAt: new Date() } });

    const other = conversation.clientId === profile.id ? conversation.freelancer : conversation.client;
    await this.notifyMessage(other, conversation, profile.displayName, text || "Te envió un archivo.");
    return this.messageOut(message, profile.id);
  }

  async createOffer(user: JobUser, conversationId: string, body: any) {
    const { profile, conversation } = await this.participantConversation(user, conversationId);
    await this.assertNoActiveContract(conversation.id);
    const amount = Number(body?.amount);
    if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) throw new BadRequestException("El precio debe estar entre 1 y 1.000.000");
    const deliveryDays = int(body?.deliveryDays);
    if (!deliveryDays || deliveryDays < 1 || deliveryDays > 730) throw new BadRequestException("El plazo debe estar entre 1 y 730 días");
    const note = longText(body?.note, 1000) || null;
    if (note) assertNoContactData(note);

    const summary = `Oferta: ${money(amount, "USD")} · ${deliveryDays} días`;
    const offer = await this.prisma.$transaction(async (tx) => {
      await tx.jobOffer.updateMany({
        where: { conversationId: conversation.id, status: "pending" },
        data: { status: "superseded" },
      });
      const created = await tx.jobOffer.create({
        data: { conversationId: conversation.id, fromId: profile.id, amount, deliveryDays, note, currency: "USD" },
      });
      await tx.jobMessage.create({
        data: { conversationId: conversation.id, senderId: profile.id, kind: "offer", body: summary, offerId: created.id },
      });
      await tx.jobConversation.update({ where: { id: conversation.id }, data: { lastMessageAt: new Date() } });
      return created;
    });

    const other = conversation.clientId === profile.id ? conversation.freelancer : conversation.client;
    await this.notifyMessage(other, conversation, profile.displayName, summary);
    return { id: offer.id, amount: num(offer.amount), currency: offer.currency, deliveryDays: offer.deliveryDays, note: offer.note, status: offer.status };
  }

  async respondOffer(user: JobUser, offerId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    const action = String(body?.action || "");
    if (action !== "accept" && action !== "decline") throw new BadRequestException("Elige aceptar o rechazar la oferta.");
    const offer = await this.prisma.jobOffer.findUnique({
      where: { id: String(offerId) },
      include: {
        from: { select: { id: true, displayName: true, user: { select: { email: true } } } },
        conversation: {
          include: {
            client: { select: this.participantSelect() },
            freelancer: { select: this.participantSelect() },
            project: { select: { id: true, title: true, status: true } },
          },
        },
      },
    });
    if (!offer) throw new NotFoundException("Oferta no encontrada");
    if (offer.conversation.clientId !== profile.id && offer.conversation.freelancerId !== profile.id) {
      throw new ForbiddenException("Esta oferta no es tuya.");
    }
    if (offer.fromId === profile.id) throw new ForbiddenException("No puedes responder tu propia oferta.");
    if (offer.status !== "pending") throw new ConflictException("Esta oferta ya no está pendiente.");

    const status = action === "accept" ? "accepted" : "declined";
    const summary = action === "accept" ? `Oferta aceptada: ${money(offer.amount, offer.currency)} · ${offer.deliveryDays} días` : "Oferta rechazada";
    await this.prisma.$transaction(async (tx) => {
      await tx.jobOffer.update({ where: { id: offer.id }, data: { status } });
      if (action === "accept") {
        await tx.jobOffer.updateMany({
          where: { conversationId: offer.conversationId, status: "pending", id: { not: offer.id } },
          data: { status: "superseded" },
        });
      }
      await tx.jobMessage.create({
        data: { conversationId: offer.conversationId, senderId: profile.id, kind: "system", body: summary },
      });
      await tx.jobConversation.update({ where: { id: offer.conversationId }, data: { lastMessageAt: new Date() } });
    });

    try {
      if (offer.from.user?.email) {
        await this.email.sendJobNewMessageEmail({
          to: offer.from.user.email,
          name: offer.from.displayName,
          senderName: profile.displayName,
          projectTitle: offer.conversation.project?.title || null,
          snippet: summary,
          conversationId: offer.conversationId,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar la oferta por correo: ${err?.message || err}`);
    }
    return { id: offer.id, status };
  }

  private async notifyMessage(other: any, conversation: any, senderName: string, snippet: string) {
    try {
      if (other?.user?.email) {
        await this.email.sendJobNewMessageEmail({
          to: other.user.email,
          name: other.displayName,
          senderName,
          projectTitle: conversation.project?.title || null,
          snippet,
          conversationId: conversation.id,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar el mensaje por correo: ${err?.message || err}`);
    }
  }
}
