import { Body, Controller, Get, Param, Post, Put, Res, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JobUser } from "./job.service";
import { JobContractsService } from "./job-contracts.service";

/** Klibix Job: contratos con hitos, aceptación de ambas partes y PDF. */
@ApiTags("job-contracts")
@Controller("job/contracts")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobContractsController {
  constructor(private contracts: JobContractsService) {}

  @Get()
  @ApiOperation({ summary: "Contratos del usuario" })
  list(@CurrentUser() user: JobUser) {
    return this.contracts.list(user);
  }

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: "Crear un contrato en borrador desde una conversación" })
  create(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.contracts.create(user, body);
  }

  @Get(":id/pdf")
  @ApiOperation({ summary: "Descargar el contrato en PDF" })
  async pdf(@CurrentUser() user: JobUser, @Param("id") id: string, @Res() res: Response) {
    const file = await this.contracts.pdf(user, id);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.send(file.body);
  }

  @Get(":id")
  @ApiOperation({ summary: "Detalle del contrato con hitos y versiones" })
  detail(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.contracts.detail(user, id);
  }

  @Put(":id")
  @ApiOperation({ summary: "Editar un contrato en borrador o enviado (nueva versión)" })
  update(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.contracts.update(user, id, body);
  }

  @Post(":id/send")
  @ApiOperation({ summary: "Enviar el contrato a la otra parte para aceptación" })
  send(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.contracts.send(user, id);
  }

  @Post(":id/accept")
  @ApiOperation({ summary: "Aceptar la versión actual del contrato" })
  accept(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.contracts.accept(user, id);
  }

  @Post(":id/cancel")
  @ApiOperation({ summary: "Cancelar el contrato" })
  cancel(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.contracts.cancel(user, id, body);
  }

  @Post(":id/status")
  @ApiOperation({ summary: "Pasar el contrato a entrega o completado" })
  status(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.contracts.setStatus(user, id, body);
  }
}
