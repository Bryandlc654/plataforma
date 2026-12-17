import {
  Controller, Post, Get, Param, UseGuards, Res, Header, Query, Body, BadRequestException, NotFoundException,
} from "@nestjs/common";
import { Response } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { PublishingService } from "./publishing.service";
import { OrdersService } from "../orders/orders.service";
import { checkoutOrderInput, parseCheckoutItems } from "../orders/checkout-input";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { Public } from "../../common/decorators/public.decorator";
import { Throttle } from "@nestjs/throttler";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@ApiTags("publishing")
@Controller()
export class PublishingController {
  constructor(
    private publishingService: PublishingService,
    private ordersService: OrdersService,
  ) {}

  @RequirePermissions(PERMISSIONS.SITE_PUBLISH)
  @Post("sites/:id/publish")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Publish a site" })
  async publish(@Param("id") id: string, @CurrentUser() user: any) {
    return this.publishingService.publish(id, user.tenantId);
  }

  @RequirePermissions(PERMISSIONS.SITE_PUBLISH)
  @Post("sites/:id/unpublish")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Unpublish a site" })
  async unpublish(@Param("id") id: string, @CurrentUser() user: any) {
    return this.publishingService.unpublish(id, user.tenantId);
  }

  @RequirePermissions(PERMISSIONS.SITE_READ)
  @Get("sites/:id/preview")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get site preview data" })
  async preview(@Param("id") id: string, @CurrentUser() user: any) {
    return this.publishingService.preview(id, user.tenantId);
  }

  @Public()
  @Get("p/:subdomain")
  @Header("Content-Type", "text/html; charset=utf-8")
  @ApiOperation({ summary: "Public site - renders full HTML" })
  async getPublicSite(
    @Param("subdomain") subdomain: string,
    @Query("path") path: string,
    @Res() res: Response
  ) {
    const { html, status } = await this.publishingService.getPublicHtml(subdomain, path);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(status).send(html);
  }

  @Public()
  @Get("p/:subdomain/sitemap.xml")
  @ApiOperation({ summary: "Public sitemap.xml" })
  async getSitemap(@Param("subdomain") subdomain: string, @Res() res: Response) {
    const xml = await this.publishingService.getPublicSitemap(subdomain);
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  }

  @Public()
  @Get("p/:subdomain/checkout")
  @Header("Content-Type", "text/html; charset=utf-8")
  @ApiOperation({ summary: "Public checkout page - cart summary + cod form" })
  async getPublicCheckout(@Param("subdomain") subdomain: string, @Res() res: Response) {
    const { html, status } = await this.publishingService.getPublicHtml(subdomain, "/checkout");
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(status).send(html);
  }

  @Public()
  @Get("p/:subdomain/robots.txt")
  @ApiOperation({ summary: "Public robots.txt" })
  async getRobots(@Param("subdomain") subdomain: string, @Res() res: Response) {
    const txt = await this.publishingService.getPublicRobots(subdomain);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.send(txt);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post("p/:subdomain/orders")
  @ApiOperation({ summary: "Public checkout - creates order (cash on delivery or bank transfer)" })
  async checkout(
    @Param("subdomain") subdomain: string,
    @Body() body: any,
  ) {
    const tenantId = await this.publishingService.resolveTenantBySubdomain(subdomain);
    if (!tenantId) throw new NotFoundException("Sitio no encontrado");

    const items = parseCheckoutItems(body);
    // PayPal y Payphone tienen sus propias rutas: aquí solo llegan los métodos que se cobran fuera de línea.
    const method = body?.paymentMethod === "transfer" ? "transfer" : "cod";
    if (!(await this.publishingService.offlineMethodAvailable(tenantId, method))) {
      throw new BadRequestException(`Esta tienda no acepta ${method === "transfer" ? "transferencias" : "pago contra entrega"}. Elige otro método de pago.`);
    }
    const order = await this.ordersService.create(tenantId, checkoutOrderInput(body, items, method));
    // Contra entrega o transferencia: el pedido ya es real, se avisa al comprador y al vendedor.
    await this.ordersService.notifyOrder(order.id);

    return { id: order.id, status: order.status, totalAmount: String(order.totalAmount), deliveryFee: String(order.deliveryFee ?? 0), currency: order.currency, paymentMethod: order.paymentMethod };
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post("p/:subdomain/cart")
  @ApiOperation({ summary: "Public cart - current price, stock and availability of cart items" })
  async refreshCart(@Param("subdomain") subdomain: string, @Body() body: any) {
    const tenantId = await this.publishingService.resolveTenantBySubdomain(subdomain);
    if (!tenantId) throw new NotFoundException("Sitio no encontrado");
    const ids = Array.isArray(body?.ids) ? body.ids : [];
    return this.ordersService.cartSnapshot(tenantId, ids);
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post("p/:subdomain/coupon")
  @ApiOperation({ summary: "Public checkout - validates a coupon and returns the discount" })
  async quoteCoupon(@Param("subdomain") subdomain: string, @Body() body: any) {
    const tenantId = await this.publishingService.resolveTenantBySubdomain(subdomain);
    if (!tenantId) throw new NotFoundException("Sitio no encontrado");
    return this.ordersService.quoteCoupon(tenantId, String(body?.code || ""), Number(body?.subtotal) || 0);
  }
}
