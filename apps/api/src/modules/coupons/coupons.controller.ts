import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from "@nestjs/common";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { CouponsService } from "./coupons.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@ApiTags("coupons")
@Controller("coupons")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CouponsController {
  constructor(private couponsService: CouponsService) {}

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Post() @ApiOperation({ summary: "Create coupon" }) async create(@CurrentUser() user: any, @Body() body: any) { return this.couponsService.create(user.tenantId, body); }
  @RequirePermissions(PERMISSIONS.SITE_READ)
  @Get() @ApiOperation({ summary: "List coupons" }) async findAll(@CurrentUser() user: any) { return this.couponsService.findAll(user.tenantId); }
  @RequirePermissions(PERMISSIONS.SITE_READ)
  @Get("validate/:code") @ApiOperation({ summary: "Validate coupon" }) async validate(@CurrentUser() user: any, @Param("code") code: string) { return this.couponsService.validate(user.tenantId, code); }
  @RequirePermissions(PERMISSIONS.SITE_UPDATE)
  @Put(":id") @ApiOperation({ summary: "Update coupon" }) async update(@CurrentUser() user: any, @Param("id") id: string, @Body() body: any) { return this.couponsService.update(id, user.tenantId, body); }
  @RequirePermissions(PERMISSIONS.SITE_UPDATE)
  @Delete(":id") @ApiOperation({ summary: "Delete coupon" }) async remove(@CurrentUser() user: any, @Param("id") id: string) { return this.couponsService.remove(id, user.tenantId); }
}
