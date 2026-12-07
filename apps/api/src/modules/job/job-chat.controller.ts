import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JobUser } from "./job.service";
import { JobChatService } from "./job-chat.service";

/** Klibix Job: mensajería interna y ofertas/contraofertas. */
@ApiTags("job-chat")
@Controller("job")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobChatController {
  constructor(private chat: JobChatService) {}

  @Get("conversations")
  @ApiOperation({ summary: "Conversaciones del usuario con mensajes sin leer" })
  list(@CurrentUser() user: JobUser) {
    return this.chat.list(user);
  }

  @Post("conversations")
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: "Abrir o recuperar una conversación por proyecto o desde un perfil" })
  create(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.chat.create(user, body);
  }

  @Get("conversations/:id")
  @ApiOperation({ summary: "Mensajes, ofertas y contratos de una conversación" })
  detail(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.chat.detail(user, id);
  }

  @Post("conversations/:id/messages")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: "Enviar un mensaje (bloquea datos de contacto sin contrato activo)" })
  send(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.chat.sendMessage(user, id, body);
  }

  @Post("conversations/:id/offers")
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: "Enviar una oferta o contraoferta de precio y plazo" })
  offer(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.chat.createOffer(user, id, body);
  }

  @Post("offers/:id/respond")
  @ApiOperation({ summary: "Aceptar o rechazar una oferta recibida" })
  respond(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.chat.respondOffer(user, id, body);
  }
}
