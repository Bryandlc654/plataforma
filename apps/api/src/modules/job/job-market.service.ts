import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { isJobCategory } from "./job-categories";
import { isJobAdmin, JobUser } from "./job.service";
import { slugify } from "./job-profile";
import { JobReviewsService } from "./job-reviews.service";

const MAX_ATTACHMENTS = 5;
const MAX_PROJECTS_PAGE = 200;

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

function list(value: unknown, maxItems: number, maxLen: number): string[] {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const s = str(item, maxLen);
    if (!s || seen.has(s.toLowerCase())) continue;
    seen.add(s.toLowerCase());
    out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

const num = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));
const int = (value: unknown): number | null => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};

@Injectable()
export class JobMarketService {
  constructor(
    private prisma: PrismaService,
    private reviews: JobReviewsService,
  ) {}

  private async requireProfile(userId: string) {
    const profile = await this.prisma.jobProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException("Primero elige si vas a trabajar o a contratar.");
    return profile;
  }

  private projectOut(project: any) {
    return {
      ...project,
      budgetAmount: num(project.budgetAmount),
      createdAt: project.createdAt,
      deadline: project.deadline,
    };
  }

  private proposalOut(proposal: any) {
    return { ...proposal, amount: num(proposal.amount) };
  }

  private publicProfile(p: any, rating?: { average: number; count: number }) {
    return {
      id: p.id,
      displayName: p.displayName,
      headline: p.headline,
      bio: p.bio,
      category: p.category,
      skills: Array.isArray(p.skills) ? p.skills : [],
      hourlyRate: num(p.hourlyRate),
      currency: p.currency,
      languages: Array.isArray(p.languages) ? p.languages : [],
      portfolio: Array.isArray(p.portfolio) ? p.portfolio : [],
      country: p.country,
      city: p.city,
      avatarUrl: p.avatarUrl,
      publicSlug: p.publicSlug,
      identityVerified: p.identityStatus === "verified",
      credentialsVerified: p._count?.credentials ?? 0,
      rating: rating?.average ?? 0,
      ratingCount: rating?.count ?? 0,
      createdAt: p.createdAt,
    };
  }

  // ─── Perfil público y directorio ───────────────────────────────────────────

  async setVisibility(user: JobUser, body: any) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "freelancer") throw new ForbiddenException("Solo los freelancers tienen perfil público.");
    const isPublic = body?.isPublic === true;
    let publicSlug = profile.publicSlug;
    if (isPublic && !publicSlug) publicSlug = await this.uniqueSlug(profile.displayName);
    await this.prisma.jobProfile.update({ where: { id: profile.id }, data: { isPublic, publicSlug } });
    return { isPublic, publicSlug };
  }

  private async uniqueSlug(name: string): Promise<string> {
    const base = slugify(name) || "freelancer";
    let slug = base;
    for (let i = 2; i < 100; i++) {
      const exists = await this.prisma.jobProfile.findUnique({ where: { publicSlug: slug }, select: { id: true } });
      if (!exists) return slug;
      slug = `${base}-${i}`;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  async directory(query: any) {
    const page = Math.max(1, int(query?.page) || 1);
    const limit = Math.min(48, Math.max(1, int(query?.limit) || 12));
    const where: any = { role: "freelancer", isPublic: true };

    if (isJobCategory(query?.category)) where.category = query.category;
    const country = str(query?.country, 60);
    if (country) where.country = { contains: country };
    if (query?.verified === "1" || query?.verified === "true") where.identityStatus = "verified";

    const minRate = Number(query?.minRate);
    const maxRate = Number(query?.maxRate);
    if (Number.isFinite(minRate) && minRate > 0) where.hourlyRate = { ...(where.hourlyRate || {}), gte: minRate };
    if (Number.isFinite(maxRate) && maxRate > 0) where.hourlyRate = { ...(where.hourlyRate || {}), lte: maxRate };

    const q = str(query?.q, 80);
    if (q) {
      where.OR = [
        { displayName: { contains: q } },
        { headline: { contains: q } },
        { bio: { contains: q } },
        { category: { contains: q } },
      ];
    }

    const skill = str(query?.skill, 40).toLowerCase();
    const include = { _count: { select: { credentials: { where: { status: "verified" } } } } };

    if (!skill) {
      const [total, rows] = await Promise.all([
        this.prisma.jobProfile.count({ where }),
        this.prisma.jobProfile.findMany({
          where,
          orderBy: { updatedAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
          include,
        }),
      ]);
      rows.sort((a, b) => Number(b.identityStatus === "verified") - Number(a.identityStatus === "verified"));
      const ratings = await this.reviews.ratingsFor(rows.map((p) => p.id));
      return { items: rows.map((p) => this.publicProfile(p, ratings.get(p.id))), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
    }

    // MySQL no permite ordenar/filtrar cómodamente dentro del JSON de habilidades:
    // se filtra en memoria sobre una muestra acotada.
    const rows = await this.prisma.jobProfile.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: MAX_PROJECTS_PAGE,
      include,
    });
    const filtered = rows.filter((p) => (Array.isArray(p.skills) ? (p.skills as string[]) : []).some((s) => String(s).toLowerCase().includes(skill)));
    filtered.sort((a, b) => Number(b.identityStatus === "verified") - Number(a.identityStatus === "verified"));

    const total = filtered.length;
    const ratings = await this.reviews.ratingsFor(filtered.slice((page - 1) * limit, page * limit).map((p) => p.id));
    const items = filtered.slice((page - 1) * limit, page * limit).map((p) => this.publicProfile(p, ratings.get(p.id)));
    return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }

  async publicProfileBySlug(slug: string) {
    const clean = str(slug, 80);
    if (!clean) throw new NotFoundException("Perfil no encontrado");
    const profile = await this.prisma.jobProfile.findFirst({
      where: { publicSlug: clean, isPublic: true, role: "freelancer" },
      include: {
        user: { select: { isVerified: true } },
        credentials: {
          where: { status: "verified" },
          orderBy: { createdAt: "desc" },
          select: { id: true, type: true, title: true, issuer: true, issuedAt: true, expiresAt: true, credentialUrl: true },
        },
        _count: { select: { credentials: { where: { status: "verified" } } } },
      },
    });
    if (!profile) throw new NotFoundException("Perfil no encontrado");
    const [rating, recent] = await Promise.all([this.reviews.summary(profile.id), this.reviews.recentFor(profile.id)]);
    return {
      ...this.publicProfile(profile, rating),
      emailVerified: !!profile.user?.isVerified,
      credentials: profile.credentials,
      reviews: recent,
    };
  }

  // ─── Proyectos del cliente ─────────────────────────────────────────────────

  async createProject(user: JobUser, body: any) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "client") throw new ForbiddenException("Solo los clientes pueden publicar proyectos.");
    const account = await this.prisma.user.findUnique({ where: { id: user.id }, select: { isVerified: true } });
    if (!account?.isVerified) throw new ForbiddenException("Verifica tu correo antes de publicar un proyecto.");
    if (profile.identityStatus !== "verified") throw new ForbiddenException("Verifica tu identidad antes de publicar un proyecto.");

    const title = str(body?.title, 150);
    if (title.length < 5) throw new BadRequestException("Escribe un título de al menos 5 caracteres");
    const description = longText(body?.description, 8000);
    if (description.length < 30) throw new BadRequestException("Describe el proyecto en al menos 30 caracteres");
    const category = String(body?.category || "");
    if (!isJobCategory(category)) throw new BadRequestException("Elige una categoría de la lista");
    const budgetType = body?.budgetType === "hourly" ? "hourly" : "fixed";
    const budgetAmount = Number(body?.budgetAmount);
    if (!Number.isFinite(budgetAmount) || budgetAmount < 1 || budgetAmount > 1_000_000) {
      throw new BadRequestException("El presupuesto debe estar entre 1 y 1.000.000");
    }
    const deadline = dateOrNull(body?.deadline, "entrega");
    if (deadline && deadline.getTime() < Date.now() - 86400000) throw new BadRequestException("La fecha de entrega no puede estar en el pasado");
    const skills = list(body?.skills, 15, 40);

    const rawIds: string[] = Array.isArray(body?.attachmentIds) ? body.attachmentIds.map((x: unknown) => String(x)) : [];
    const attachmentIds = Array.from(new Set(rawIds.filter(Boolean))).slice(0, MAX_ATTACHMENTS);
    let attachments: Array<{ fileId: string; name: string | null }> = [];
    if (attachmentIds.length) {
      const files = await this.prisma.jobFile.findMany({
        where: { id: { in: attachmentIds }, ownerId: user.id, purpose: "project" },
        select: { id: true, originalName: true },
      });
      if (files.length !== attachmentIds.length) throw new BadRequestException("Uno de los archivos no es válido. Vuelve a subirlo.");
      attachments = files.map((f) => ({ fileId: f.id, name: f.originalName || "adjunto" }));
    }

    const project = await this.prisma.jobProject.create({
      data: {
        clientId: profile.id,
        title,
        description,
        category,
        skills,
        budgetType,
        budgetAmount,
        currency: "USD",
        deadline,
        status: "open",
        attachments: attachments.length ? { create: attachments } : undefined,
      },
      include: { client: { select: this.clientSelect() }, _count: { select: { proposals: true } } },
    });
    return this.projectOut(project);
  }

  async updateProject(user: JobUser, id: string, body: any) {
    const profile = await this.requireProfile(user.id);
    const project = await this.prisma.jobProject.findUnique({ where: { id: String(id) } });
    if (!project) throw new NotFoundException("Proyecto no encontrado");
    if (project.clientId !== profile.id) throw new ForbiddenException("Este proyecto no es tuyo.");

    const data: any = {};
    if (body?.title !== undefined) {
      const title = str(body.title, 150);
      if (title.length < 5) throw new BadRequestException("Escribe un título de al menos 5 caracteres");
      data.title = title;
    }
    if (body?.description !== undefined) {
      const description = longText(body.description, 8000);
      if (description.length < 30) throw new BadRequestException("Describe el proyecto en al menos 30 caracteres");
      data.description = description;
    }
    if (body?.category !== undefined) {
      if (!isJobCategory(body.category)) throw new BadRequestException("Elige una categoría de la lista");
      data.category = body.category;
    }
    if (body?.skills !== undefined) data.skills = list(body.skills, 15, 40);
    if (body?.budgetType !== undefined) data.budgetType = body.budgetType === "hourly" ? "hourly" : "fixed";
    if (body?.budgetAmount !== undefined) {
      const amount = Number(body.budgetAmount);
      if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) throw new BadRequestException("El presupuesto debe estar entre 1 y 1.000.000");
      data.budgetAmount = amount;
    }
    if (body?.deadline !== undefined) {
      const deadline = dateOrNull(body.deadline, "entrega");
      if (deadline && deadline.getTime() < Date.now() - 86400000) throw new BadRequestException("La fecha de entrega no puede estar en el pasado");
      data.deadline = deadline;
    }
    if (body?.status !== undefined) {
      if (!["open", "paused", "closed"].includes(body.status)) throw new BadRequestException("Estado no válido");
      data.status = body.status;
    }

    const updated = await this.prisma.jobProject.update({
      where: { id: project.id },
      data,
      include: { client: { select: this.clientSelect() }, _count: { select: { proposals: true } } },
    });
    return this.projectOut(updated);
  }

  private clientSelect() {
    return {
      displayName: true,
      companyName: true,
      country: true,
      city: true,
      avatarUrl: true,
      publicSlug: true,
      identityStatus: true,
    };
  }

  async myProjects(user: JobUser) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "client") return { items: [] };
    const rows = await this.prisma.jobProject.findMany({
      where: { clientId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { client: { select: this.clientSelect() }, _count: { select: { proposals: true, attachments: true } } },
    });
    return { items: rows.map((p) => this.projectOut(p)) };
  }

  async listProjects(user: JobUser, query: any) {
    const profile = await this.requireProfile(user.id);
    const page = Math.max(1, int(query?.page) || 1);
    const limit = Math.min(48, Math.max(1, int(query?.limit) || 12));
    const where: any = { status: "open" };

    if (isJobCategory(query?.category)) where.category = query.category;
    if (query?.budgetType === "fixed" || query?.budgetType === "hourly") where.budgetType = query.budgetType;
    const q = str(query?.q, 80);
    if (q) where.OR = [{ title: { contains: q } }, { description: { contains: q } }];

    const savedOnly = query?.saved === "1" || query?.saved === "true";
    if (savedOnly) {
      const saved = await this.prisma.jobSavedProject.findMany({ where: { profileId: profile.id }, select: { projectId: true } });
      if (!saved.length) return { items: [], total: 0, page, pages: 1, savedOnly };
      where.id = { in: saved.map((s) => s.projectId) };
    }

    const skill = str(query?.skill, 40).toLowerCase();
    const include = { client: { select: this.clientSelect() }, _count: { select: { proposals: true } } };

    let total = 0;
    let items: any[] = [];
    if (!skill) {
      const [count, rows] = await Promise.all([
        this.prisma.jobProject.count({ where }),
        this.prisma.jobProject.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
          include,
        }),
      ]);
      total = count;
      items = rows;
    } else {
      const rows = await this.prisma.jobProject.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: MAX_PROJECTS_PAGE,
        include,
      });
      const filtered = rows.filter((p) => (Array.isArray(p.skills) ? (p.skills as string[]) : []).some((s) => String(s).toLowerCase().includes(skill)));
      total = filtered.length;
      items = filtered.slice((page - 1) * limit, page * limit);
    }

    const ids = items.map((p) => p.id);
    const savedRows = ids.length
      ? await this.prisma.jobSavedProject.findMany({ where: { profileId: profile.id, projectId: { in: ids } }, select: { projectId: true } })
      : [];
    const savedIds = new Set(savedRows.map((s) => s.projectId));
    const proposals = ids.length
      ? await this.prisma.jobProposal.findMany({ where: { freelancerId: profile.id, projectId: { in: ids } }, select: { projectId: true, status: true } })
      : [];
    const byProject = new Map(proposals.map((p) => [p.projectId, p.status]));

    return {
      items: items.map((p) => ({ ...this.projectOut(p), saved: savedIds.has(p.id), myProposalStatus: byProject.get(p.id) || null })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      savedOnly,
    };
  }

  async projectDetail(user: JobUser, id: string) {
    const profile = await this.requireProfile(user.id);
    const project = await this.prisma.jobProject.findUnique({
      where: { id: String(id) },
      include: {
        client: { select: { ...this.clientSelect(), id: true } },
        attachments: { select: { id: true, fileId: true, name: true, file: { select: { size: true, mimeType: true } } } },
        _count: { select: { proposals: true } },
      },
    });
    if (!project) throw new NotFoundException("Proyecto no encontrado");

    const isOwner = project.clientId === profile.id;
    const admin = isJobAdmin(user);
    const proposals = isOwner || admin
      ? await this.prisma.jobProposal.findMany({
          where: { projectId: project.id },
          orderBy: { createdAt: "asc" },
          include: {
            freelancer: {
              select: {
                id: true, displayName: true, headline: true, category: true, hourlyRate: true, currency: true,
                country: true, city: true, avatarUrl: true, publicSlug: true, identityStatus: true, skills: true,
              },
            },
          },
        })
      : [];

    const myProposal = !isOwner
      ? await this.prisma.jobProposal.findUnique({
          where: { projectId_freelancerId: { projectId: project.id, freelancerId: profile.id } },
        })
      : null;
    const saved = await this.prisma.jobSavedProject.findUnique({
      where: { profileId_projectId: { profileId: profile.id, projectId: project.id } },
      select: { id: true },
    }).catch(() => null);

    return {
      project: { ...this.projectOut(project), isOwner },
      proposals: proposals.map((p) => this.proposalOut(p)),
      myProposal: myProposal ? this.proposalOut(myProposal) : null,
      saved: !!saved,
      role: profile.role,
    };
  }

  // ─── Propuestas ────────────────────────────────────────────────────────────

  async addProposal(user: JobUser, projectId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "freelancer") throw new ForbiddenException("Solo los freelancers pueden enviar propuestas.");
    const project = await this.prisma.jobProject.findUnique({ where: { id: String(projectId) } });
    if (!project) throw new NotFoundException("Proyecto no encontrado");
    if (project.status !== "open") throw new ForbiddenException("Este proyecto ya no recibe propuestas.");
    if (project.clientId === profile.id) throw new ForbiddenException("No puedes enviar una propuesta a tu propio proyecto.");

    const amount = Number(body?.amount);
    if (!Number.isFinite(amount) || amount < 1 || amount > 1_000_000) throw new BadRequestException("El precio debe estar entre 1 y 1.000.000");
    const deliveryDays = int(body?.deliveryDays);
    if (!deliveryDays || deliveryDays < 1 || deliveryDays > 730) throw new BadRequestException("El plazo debe estar entre 1 y 730 días");
    const coverLetter = longText(body?.coverLetter, 3000);
    if (coverLetter.length < 20) throw new BadRequestException("Escribe una carta de al menos 20 caracteres");

    try {
      const proposal = await this.prisma.jobProposal.create({
        data: {
          projectId: project.id,
          freelancerId: profile.id,
          amount,
          currency: project.currency,
          deliveryDays,
          coverLetter,
        },
      });
      return this.proposalOut(proposal);
    } catch (err: any) {
      if (err?.code === "P2002") throw new ConflictException("Ya enviaste una propuesta a este proyecto.");
      throw err;
    }
  }

  async myProposals(user: JobUser) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "freelancer") return { items: [] };
    const rows = await this.prisma.jobProposal.findMany({
      where: { freelancerId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        project: {
          select: { id: true, title: true, category: true, budgetType: true, budgetAmount: true, currency: true, status: true, createdAt: true },
        },
      },
    });
    return {
      items: rows.map((p) => ({
        ...this.proposalOut(p),
        project: p.project ? this.projectOut(p.project) : null,
      })),
    };
  }

  async projectProposals(user: JobUser, projectId: string) {
    const profile = await this.requireProfile(user.id);
    const project = await this.prisma.jobProject.findUnique({ where: { id: String(projectId) }, select: { id: true, clientId: true } });
    if (!project) throw new NotFoundException("Proyecto no encontrado");
    if (project.clientId !== profile.id && !isJobAdmin(user)) throw new ForbiddenException("Este proyecto no es tuyo.");
    const rows = await this.prisma.jobProposal.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: "asc" },
      include: {
        freelancer: {
          select: {
            id: true, displayName: true, headline: true, category: true, hourlyRate: true, currency: true,
            country: true, city: true, avatarUrl: true, publicSlug: true, identityStatus: true, skills: true,
          },
        },
      },
    });
    return rows.map((p) => this.proposalOut(p));
  }

  async setProposalStatus(user: JobUser, proposalId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "client") throw new ForbiddenException("Solo el cliente puede revisar las propuestas.");
    const status = String(body?.status || "");
    if (!["submitted", "shortlisted", "discarded"].includes(status)) throw new BadRequestException("Estado no válido");
    const proposal = await this.prisma.jobProposal.findUnique({
      where: { id: String(proposalId) },
      include: { project: { select: { clientId: true } } },
    });
    if (!proposal) throw new NotFoundException("Propuesta no encontrada");
    if (proposal.project.clientId !== profile.id) throw new ForbiddenException("Esta propuesta no es de un proyecto tuyo.");
    const updated = await this.prisma.jobProposal.update({ where: { id: proposal.id }, data: { status } });
    return this.proposalOut(updated);
  }

  // ─── Guardados ─────────────────────────────────────────────────────────────

  async toggleSaved(user: JobUser, projectId: string) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "freelancer") throw new ForbiddenException("Solo los freelancers pueden guardar proyectos.");
    const project = await this.prisma.jobProject.findUnique({ where: { id: String(projectId) }, select: { id: true } });
    if (!project) throw new NotFoundException("Proyecto no encontrado");
    const existing = await this.prisma.jobSavedProject.findUnique({
      where: { profileId_projectId: { profileId: profile.id, projectId: project.id } },
      select: { id: true },
    });
    if (existing) {
      await this.prisma.jobSavedProject.delete({ where: { id: existing.id } });
      return { saved: false };
    }
    await this.prisma.jobSavedProject.create({ data: { profileId: profile.id, projectId: project.id } });
    return { saved: true };
  }

  async savedProjects(user: JobUser) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "freelancer") return { items: [] };
    const rows = await this.prisma.jobSavedProject.findMany({
      where: { profileId: profile.id },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        project: {
          include: { client: { select: this.clientSelect() }, _count: { select: { proposals: true } } },
        },
      },
    });
    return { items: rows.filter((r) => r.project.status === "open").map((r) => ({ ...this.projectOut(r.project), saved: true })) };
  }
}
