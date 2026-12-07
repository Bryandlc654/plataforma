import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { v4 as uuid } from "uuid";
import { EmailService } from "../email/email.service";
import { roleLabel } from "../../shared/index";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(private prisma: PrismaService, private emailService: EmailService) {}

  /** El correo no debe frenar la invitación: si falla, queda registrada y se puede reenviar. */
  private async notify(to: string, tenantName: string, invitedBy: string, role: string, token?: string) {
    try {
      const inviter = await this.prisma.user.findUnique({ where: { id: invitedBy }, select: { firstName: true, lastName: true, email: true } });
      const inviterName = [inviter?.firstName, inviter?.lastName].filter(Boolean).join(" ") || inviter?.email || "Alguien";
      await this.emailService.sendInvitationEmail({ to, tenantName, inviterName, roleLabel: roleLabel(role), token });
      return true;
    } catch (err: any) {
      this.logger.warn(`No se pudo enviar la invitación a ${to}: ${err?.message}`);
      return false;
    }
  }

  async create(tenantId: string, invitedBy: string, raw: { email: string; roleId: string }) {
    const email = String(raw?.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new BadRequestException("Escribe un correo válido");
    if (!raw?.roleId) throw new BadRequestException("Elige un rol");
    const dto = { email, roleId: raw.roleId };
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException("Tenant not found");

    const role = await this.prisma.role.findUnique({ where: { id: dto.roleId } });
    if (!role) throw new NotFoundException("Role not found");
    if (role.level !== "tenant" || role.name === "owner") {
      throw new ForbiddenException("No puedes invitar con este rol");
    }
    if (role.tenantId !== null && role.tenantId !== tenantId) {
      throw new ForbiddenException("No puedes usar un rol de otro negocio");
    }

    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      const member = await this.prisma.userTenant.findUnique({
        where: { userId_tenantId: { userId: existing.id, tenantId } },
      });
      if (member) throw new BadRequestException("Esa persona ya es parte de tu equipo");

      // User exists, add directly
      const userTenant = await this.prisma.userTenant.create({
        data: { userId: existing.id, tenantId, invitedBy },
      });

      await this.prisma.userTenantRole.create({
        data: { userTenantId: userTenant.id, roleId: dto.roleId },
      });

      await this.prisma.auditLog.create({
        data: {
          userId: existing.id,
          tenantId,
          action: "user.invited",
          resource: "User",
          resourceId: existing.id,
          metadata: { by: invitedBy } as any,
        },
      });

      const emailSent = await this.notify(dto.email, tenant.name, invitedBy, role.name);
      return { status: "added", email: dto.email, roleId: dto.roleId, emailSent };
    }

    const pending = await this.prisma.invitation.findFirst({
      where: { tenantId, email: dto.email, status: "pending", expiresAt: { gt: new Date() } },
    });
    if (pending) throw new BadRequestException("Ya hay una invitación pendiente para ese correo. Revócala si quieres enviar otra.");

    const token = uuid();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await this.prisma.invitation.create({
      data: {
        email: dto.email,
        tenantId,
        roleId: dto.roleId,
        token,
        invitedBy,
        expiresAt,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        tenantId,
        action: "invitation.created",
        resource: "Invitation",
        resourceId: invitation.id,
        metadata: { email: dto.email } as any,
      },
    });

    const emailSent = await this.notify(dto.email, tenant.name, invitedBy, role.name, token);
    return { ...invitation, emailSent };
  }

  /** Datos públicos de una invitación para la página /invitacion (el token es el secreto). */
  async preview(token: string) {
    const invitation = await this.prisma.invitation.findUnique({ where: { token } });
    if (!invitation) throw new NotFoundException("Esta invitación no existe o fue revocada");
    const tenant = await this.prisma.tenant.findUnique({ where: { id: invitation.tenantId }, select: { name: true } });
    const role = await this.prisma.role.findUnique({ where: { id: invitation.roleId }, select: { name: true } });
    return {
      email: invitation.email,
      tenantName: tenant?.name || "",
      role: roleLabel(role?.name || ""),
      status: invitation.status,
      expired: invitation.expiresAt < new Date(),
    };
  }

  async findAll(tenantId: string) {
    return this.prisma.invitation.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }

  async accept(token: string, userId: string) {
    const invitation = await this.prisma.invitation.findUnique({
      where: { token },
    });

    if (!invitation) throw new NotFoundException("Esta invitación no existe o fue revocada");
    if (invitation.status !== "pending") throw new BadRequestException("Esta invitación ya se usó o fue revocada");
    if (invitation.expiresAt < new Date()) throw new BadRequestException("Esta invitación venció. Pide que te envíen otra.");

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
      throw new ForbiddenException("La invitación no corresponde a tu cuenta");
    }

    const existing = await this.prisma.userTenant.findUnique({
      where: {
        userId_tenantId: { userId, tenantId: invitation.tenantId },
      },
    });
    if (existing) {
      throw new BadRequestException("Ya eres miembro de este negocio");
    }

    const userTenant = await this.prisma.userTenant.create({
      data: {
        userId,
        tenantId: invitation.tenantId,
        invitedBy: invitation.invitedBy,
      },
    });

    await this.prisma.userTenantRole.create({
      data: {
        userTenantId: userTenant.id,
        roleId: invitation.roleId,
      },
    });

    await this.prisma.invitation.update({
      where: { id: invitation.id },
      data: { status: "accepted", acceptedAt: new Date() },
    });

    await this.prisma.auditLog.create({
      data: {
        userId,
        tenantId: invitation.tenantId,
        action: "invitation.accepted",
        resource: "Invitation",
        resourceId: invitation.id,
      },
    });

    return { status: "accepted", tenantId: invitation.tenantId };
  }

  async revoke(id: string, tenantId: string) {
    const invitation = await this.prisma.invitation.findUnique({ where: { id } });
    if (!invitation) throw new NotFoundException("Invitation not found");
    if (invitation.tenantId !== tenantId) {
      throw new ForbiddenException("No puedes revocar esta invitación");
    }

    return this.prisma.invitation.update({
      where: { id },
      data: { status: "revoked" },
    });
  }

  async getUserInvitations(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");

    return this.prisma.invitation.findMany({
      where: { email: user.email, status: "pending" },
      include: {
        inviter: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }
}
