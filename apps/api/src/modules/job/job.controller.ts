import { Body, Controller, Delete, Get, Param, Post, Put, Query, Res, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Response } from "express";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";
import { isJobAdmin, JobService, JobUser } from "./job.service";
import { JOB_FILE_MAX_BYTES, JobFilesService } from "./job-files.service";

/** Klibix Job: perfil, certificaciones y verificación de identidad de la persona que inició sesión. */
@ApiTags("job")
@Controller("job")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobController {
  constructor(private job: JobService, private files: JobFilesService) {}

  @Public()
  @Get("categories")
  @ApiOperation({ summary: "Categorías, tipos de documento y de certificación" })
  categories() {
    return this.job.categories();
  }

  @Get("me")
  me(@CurrentUser() user: JobUser) {
    return this.job.me(user);
  }

  @Post("start")
  start(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.job.start(user, body);
  }

  @Put("profile")
  updateProfile(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.job.updateProfile(user, body);
  }

  @Post("files")
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: JOB_FILE_MAX_BYTES, files: 1 } }))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Sube un documento privado (identidad o certificado)" })
  upload(@CurrentUser() user: JobUser, @UploadedFile() file: Express.Multer.File, @Query("purpose") purpose: string) {
    return this.files.save(user.id, String(purpose || ""), file);
  }

  @Post("portfolio/media")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 50 * 1024 * 1024, files: 1 } }))
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Sube una imagen o video para el portafolio (público)" })
  uploadPortfolio(@CurrentUser() user: JobUser, @UploadedFile() file: Express.Multer.File) {
    return this.job.uploadPortfolioMedia(user, file);
  }

  @Get("files/:id")
  async download(@CurrentUser() user: JobUser, @Param("id") id: string, @Res() res: Response) {
    const file = await this.files.read(id, { id: user.id, isAdmin: isJobAdmin(user) });
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(file.name)}"`);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(file.body);
  }

  @Post("credentials")
  addCredential(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.job.addCredential(user, body);
  }

  @Delete("credentials/:id")
  removeCredential(@CurrentUser() user: JobUser, @Param("id") id: string) {
    return this.job.removeCredential(user, id);
  }

  @Post("identity")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  submitIdentity(@CurrentUser() user: JobUser, @Body() body: any) {
    return this.job.submitIdentity(user, body);
  }
}

/** Revisión de identidades y certificaciones (equipo de Klibix). */
@ApiTags("job-admin")
@Controller("job/admin")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class JobAdminController {
  constructor(private job: JobService) {}

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Get("summary")
  summary() {
    return this.job.adminSummary();
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Get("identity")
  identity(@Query("status") status?: string) {
    return this.job.adminIdentityList(status);
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Get("credentials")
  credentials(@Query("status") status?: string) {
    return this.job.adminCredentialList(status);
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Post("identity/:id/review")
  reviewIdentity(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.job.reviewIdentity(user, id, body);
  }

  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @Post("credentials/:id/review")
  reviewCredential(@CurrentUser() user: JobUser, @Param("id") id: string, @Body() body: any) {
    return this.job.reviewCredential(user, id, body);
  }
}
