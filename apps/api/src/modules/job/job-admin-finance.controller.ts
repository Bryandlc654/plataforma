import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";
import { JobUser } from "./job.service";
import { JobFinanceService } from "./job-finance.service";
import { JobDisputesService } from "./job-disputes.service";
import { JobDeliveryService } from "./job-delivery.service";

/** Klibix Job: administración financiera, retiros y disputas. */
@ApiTags("job-admin-finance")
@Controller("job/admin")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobAdminFinanceController {
  constructor(
    private finance: JobFinanceService,
    private disputes: JobDisputesService,
    private deliveries: JobDeliveryService,
  ) {}

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Get("finance")
  @ApiOperation({ summary: "Métricas financieras de Klibix Job" })
  metrics() {
    return this.finance.adminMetrics();
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Get("withdrawals")
  @ApiOperation({ summary: "Solicitudes de retiro" })
  withdrawals(@Query("status") status?: string) {
    return this.finance.adminWithdrawals(status);
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Get("refunds")
  @ApiOperation({ summary: "Reembolsos pendientes de confirmar" })
  refunds() {
    return this.finance.adminPendingRefunds();
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Post("withdrawals/:id/resolve")
  @ApiOperation({ summary: "Marcar un retiro como pagado o rechazado" })
  resolveWithdrawal(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.finance.resolveWithdrawal(user, id, body);
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Get("disputes")
  @ApiOperation({ summary: "Disputas abiertas y resueltas" })
  disputeList(@Query("status") status?: string) {
    return this.disputes.adminList(status);
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Post("disputes/:id/resolve")
  @ApiOperation({ summary: "Resolver una disputa liberando el pago o reembolsando" })
  resolveDispute(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.disputes.adminResolve(user, id, body);
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Post("payments/:id/mark-refunded")
  @ApiOperation({ summary: "Confirmar un reembolso manual" })
  markRefunded(@Param("id") id: string) {
    return this.finance.markPaymentRefunded(id);
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Post("deliveries/auto-approve")
  @ApiOperation({ summary: "Ejecutar ahora la aprobación automática de entregas vencidas" })
  runAutoApprove() {
    return this.deliveries.processAutoApprovals();
  }
}
