import { Body, Controller, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { JobUser } from "./job.service";
import { JobMarketService } from "./job-market.service";

/** Klibix Job: directorio público, proyectos, propuestas y proyectos guardados. */
@ApiTags("job-market")
@Controller("job")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobMarketController {
  constructor(private market: JobMarketService) {}

  // ─── Directorio y perfil público ───────────────────────────────────────────

  @Public()
  @Get("freelancers")
  @ApiOperation({ summary: "Directorio público de freelancers" })
  directory(@Query() query: any) {
    return this.market.directory(query);
  }

  @Public()
  @Get("freelancers/:slug")
  @ApiOperation({ summary: "Perfil público de un freelancer" })
  publicProfile(@Param("slug") slug: string) {
    return this.market.publicProfileBySlug(slug);
  }

  @Put("profile/visibility")
  @ApiOperation({ summary: "Mostrar u ocultar el perfil en el directorio" })
  visibility(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.market.setVisibility(user, body);
  }

  // ─── Proyectos ─────────────────────────────────────────────────────────────

  @Get("projects/mine")
  @ApiOperation({ summary: "Proyectos publicados por el cliente" })
  myProjects(@CurrentUser() user: JobUser) {
    return this.market.myProjects(user);
  }

  @Get("projects")
  @ApiOperation({ summary: "Proyectos abiertos para freelancers" })
  projects(@CurrentUser() user: JobUser, @Query() query: any) {
    return this.market.listProjects(user, query);
  }

  @Post("projects")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: "Publicar un proyecto (cliente verificado)" })
  create(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.market.createProject(user, body);
  }

  @Get("projects/:id")
  @ApiOperation({ summary: "Detalle de un proyecto, propuestas propias y guardado" })
  detail(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.market.projectDetail(user, id);
  }

  @Put("projects/:id")
  @ApiOperation({ summary: "Editar un proyecto propio" })
  update(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.market.updateProject(user, id, body);
  }

  @Post("projects/:id/save")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: "Guardar o quitar un proyecto de guardados" })
  save(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.market.toggleSaved(user, id);
  }

  @Get("projects/:id/proposals")
  @ApiOperation({ summary: "Propuestas recibidas en un proyecto propio" })
  proposals(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.market.projectProposals(user, id);
  }

  @Post("projects/:id/proposals")
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: "Enviar una propuesta a un proyecto" })
  addProposal(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.market.addProposal(user, id, body);
  }

  @Get("proposals/mine")
  @ApiOperation({ summary: "Propuestas enviadas por el freelancer" })
  myProposals(@CurrentUser() user: JobUser) {
    return this.market.myProposals(user);
  }

  @Post("proposals/:id/status")
  @ApiOperation({ summary: "Preseleccionar o descartar una propuesta (cliente)" })
  proposalStatus(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.market.setProposalStatus(user, id, body);
  }

  @Get("saved")
  @ApiOperation({ summary: "Proyectos guardados por el freelancer" })
  saved(@CurrentUser() user: JobUser) {
    return this.market.savedProjects(user);
  }
}
