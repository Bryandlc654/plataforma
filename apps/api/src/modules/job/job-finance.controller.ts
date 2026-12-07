import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JobUser } from "./job.service";
import { JobFinanceService } from "./job-finance.service";

/** Klibix Job: pagos en garantía, saldo y retiros. */
@ApiTags("job-finance")
@Controller("job")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobFinanceController {
  constructor(private finance: JobFinanceService) {}

  @Post("contracts/:contractId/milestones/:milestoneId/pay")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: "Pagar un hito en garantía con PayPal o Payphone" })
  fund(
    @CurrentUser() user: JobUser,
    @Param("contractId") contractId: string,
    @Param("milestoneId") milestoneId: string,
    @Body() body: any,
  ) {
    return this.finance.fundMilestone(user, contractId, milestoneId, body);
  }

  @Post("payments/:id/capture")
  @ApiOperation({ summary: "Confirmar el pago de PayPal de un hito" })
  capture(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.finance.capturePaypal(user, id);
  }

  @Post("payments/:id/confirm")
  @ApiOperation({ summary: "Confirmar el pago de Payphone de un hito" })
  confirm(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.finance.confirmPayphone(user, id, body);
  }

  @Get("wallet")
  @ApiOperation({ summary: "Saldo, movimientos y retiros del freelancer" })
  wallet(@CurrentUser() user: JobUser) {
    return this.finance.wallet(user);
  }

  @Post("withdrawals")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: "Solicitar un retiro del saldo" })
  withdrawal(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.finance.requestWithdrawal(user, body);
  }
}
