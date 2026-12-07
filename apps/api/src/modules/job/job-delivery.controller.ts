import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JobUser } from "./job.service";
import { JobDeliveryService } from "./job-delivery.service";
import { JobReviewsService } from "./job-reviews.service";
import { JobDisputesService } from "./job-disputes.service";

/** Klibix Job: entregas por hito, reseñas y disputas. */
@ApiTags("job-delivery")
@Controller("job")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobDeliveryController {
  constructor(
    private deliveries: JobDeliveryService,
    private reviews: JobReviewsService,
    private disputes: JobDisputesService,
  ) {}

  @Get("milestones/:id/deliveries")
  @ApiOperation({ summary: "Entregas de un hito" })
  list(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.deliveries.list(user, id);
  }

  @Post("milestones/:id/deliveries")
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: "Entregar un hito con archivos" })
  submit(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.deliveries.submit(user, id, body);
  }

  @Post("deliveries/:id/approve")
  @ApiOperation({ summary: "Aprobar una entrega y liberar el pago del hito" })
  approve(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.deliveries.approve(user, id);
  }

  @Post("deliveries/:id/request-changes")
  @ApiOperation({ summary: "Pedir cambios en una entrega" })
  requestChanges(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.deliveries.requestChanges(user, id, body);
  }

  @Get("contracts/:id/reviews")
  @ApiOperation({ summary: "Reseñas de un contrato" })
  listReviews(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.reviews.forContract(user, id);
  }

  @Post("contracts/:id/reviews")
  @ApiOperation({ summary: "Calificar a la otra parte al completar el contrato" })
  createReview(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.reviews.create(user, id, body);
  }

  @Get("contracts/:id/disputes")
  @ApiOperation({ summary: "Disputas de un contrato" })
  listDisputes(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.disputes.forContract(user, id);
  }

  @Post("contracts/:id/disputes")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: "Abrir una disputa" })
  openDispute(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.disputes.open(user, id, body);
  }
}
