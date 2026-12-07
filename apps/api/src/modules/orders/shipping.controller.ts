import { Body, Controller, Get, NotFoundException, Put, UseGuards } from "@nestjs/common";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../../prisma/prisma.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { parseShippingInput, readShippingSettings, storeCurrency } from "./shipping";

/** Envíos de la tienda: tarifa fija o por zonas, envío gratis desde un monto y retiro en tienda. */
@ApiTags("shipping")
@Controller("shipping")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ShippingController {
  constructor(private prisma: PrismaService) {}

  private async settings(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
    if (!tenant) throw new NotFoundException("Negocio no encontrado");
    return (tenant.settings as any) || {};
  }

  @RequirePermissions(PERMISSIONS.SITE_READ)

  @Get("config")
  @ApiOperation({ summary: "Configuración de envíos de la tienda" })
  async get(@CurrentUser() user: any) {
    const settings = await this.settings(user.tenantId);
    return { ...readShippingSettings(settings), currency: storeCurrency(settings) };
  }

  @RequirePermissions(PERMISSIONS.SITE_UPDATE)

  @Put("config")
  @ApiOperation({ summary: "Guardar la configuración de envíos" })
  async update(@CurrentUser() user: any, @Body() body: any) {
    const next = parseShippingInput(body);
    const settings = await this.settings(user.tenantId);
    await this.prisma.tenant.update({
      where: { id: user.tenantId },
      data: { settings: { ...settings, shipping: next } as any },
    });
    return { ...next, currency: storeCurrency(settings) };
  }
}
