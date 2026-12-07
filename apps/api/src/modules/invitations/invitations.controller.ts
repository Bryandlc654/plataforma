import {
  Controller, Get, Post, Delete, Param, Body, UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { InvitationsService } from "./invitations.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";
import { Throttle } from "@nestjs/throttler";

@ApiTags("invitations")
@Controller("invitations")
export class InvitationsController {
  constructor(private invitationsService: InvitationsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  @ApiOperation({ summary: "Create an invitation" })
  async create(
    @CurrentUser() user: any,
    @Body() body: { email: string; roleId: string }
  ) {
    return this.invitationsService.create(user.tenantId, user.id, body);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List invitations for current tenant" })
  async findAll(@CurrentUser() user: any) {
    return this.invitationsService.findAll(user.tenantId);
  }

  @Get("mine")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get my pending invitations" })
  async getMine(@CurrentUser() user: any) {
    return this.invitationsService.getUserInvitations(user.id);
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Get(":token/preview")
  @ApiOperation({ summary: "Public invitation details for the accept page" })
  async preview(@Param("token") token: string) {
    return this.invitationsService.preview(token);
  }

  // Acepta quien tiene la sesión iniciada; el correo de su cuenta debe ser el invitado.
  @Post(":token/accept")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Accept invitation by token" })
  async accept(@CurrentUser() user: any, @Param("token") token: string) {
    return this.invitationsService.accept(token, user.id);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @RequirePermissions(PERMISSIONS.ROLE_MANAGE)
  @ApiOperation({ summary: "Revoke/delete invitation" })
  async revoke(@CurrentUser() user: any, @Param("id") id: string) {
    return this.invitationsService.revoke(id, user.tenantId);
  }
}
