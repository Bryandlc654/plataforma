import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from "@nestjs/common";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { OrdersService } from "./orders.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@ApiTags("orders")
@Controller("orders")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Post()
  @ApiOperation({ summary: "Create order" })
  async create(@CurrentUser() user: any, @Body() body: any) { return this.ordersService.create(user.tenantId, body); }

  @RequirePermissions(PERMISSIONS.SITE_READ)

  @Get()
  @ApiOperation({ summary: "List orders" })
  async findAll(@CurrentUser() user: any, @Query("status") status?: string, @Query("q") q?: string, @Query("skip") skip?: string, @Query("take") take?: string) {
    return this.ordersService.findAll(user.tenantId, status, { q, skip: Number(skip), take: Number(take) });
  }

  @RequirePermissions(PERMISSIONS.SITE_READ)

  @Get(":id")
  @ApiOperation({ summary: "Get order by ID" })
  async findById(@Param("id") id: string, @CurrentUser() user: any) { return this.ordersService.findById(id, user.tenantId); }

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Put(":id/status")
  @ApiOperation({ summary: "Update order status" })
  async updateStatus(@Param("id") id: string, @CurrentUser() user: any, @Body("status") status: string, @Body("trackingCode") trackingCode?: string) { return this.ordersService.updateStatus(id, user.tenantId, status, trackingCode); }

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Put(":id/pay")
  @ApiOperation({ summary: "Mark order as paid" })
  async markPaid(@Param("id") id: string, @CurrentUser() user: any) { return this.ordersService.markPaid(id, user.tenantId); }

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Delete(":id")
  @ApiOperation({ summary: "Delete order" })
  async remove(@Param("id") id: string, @CurrentUser() user: any) { return this.ordersService.remove(id, user.tenantId); }
}
