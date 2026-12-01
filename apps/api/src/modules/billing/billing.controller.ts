import {
  Controller, Get, Post, Param, Body, UseGuards, Query, Req, Headers,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { RawBodyRequest } from "@nestjs/common";
import type { Request } from "express";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { BillingService } from "./billing.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Public } from "../../common/decorators/public.decorator";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { PERMISSIONS } from "../../shared/index";

@ApiTags("billing")
@Controller("billing")
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Get("invoices")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get invoices for current tenant" })
  async getInvoices(@CurrentUser() user: any) {
    return this.billingService.getInvoices(user.tenantId);
  }

  @Get("invoices/:id")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get invoice by ID" })
  async getInvoice(@CurrentUser() user: any, @Param("id") id: string) {
    return this.billingService.getInvoiceById(id, user);
  }

  @Get("invoices/:tenantId/all")
  @UseGuards(JwtAuthGuard)
  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get all invoices for a tenant (admin)" })
  async getTenantInvoices(@Param("tenantId") tenantId: string) {
    return this.billingService.getInvoicesForTenantAdmin(tenantId);
  }

  @Post("payment-link")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Generate a payment link for a plan" })
  async generatePaymentLink(
    @CurrentUser() user: any,
    @Body("planSlug") planSlug: string
  ) {
    return this.billingService.generatePaymentLink(user.tenantId, planSlug);
  }

  @Post("payphone/confirm")
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: "Confirm a Payphone plan payment (required within 5 minutes)" })
  async confirmPayphone(
    @CurrentUser() user: any,
    @Body("id") id: string | number,
    @Body("clientTransactionId") clientTransactionId: string
  ) {
    return this.billingService.confirmPayphonePlanPayment(user.tenantId, id, clientTransactionId);
  }

  @Get("payment-methods")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get available payment methods for plans" })
  async getPaymentMethods() {
    return this.billingService.getPaymentMethods();
  }

  @Post("paypal/create-order")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Create a PayPal order for a plan" })
  async createPaypalOrder(
    @CurrentUser() user: any,
    @Body("planSlug") planSlug: string
  ) {
    return this.billingService.createPaypalPlanOrder(user.tenantId, planSlug);
  }

  @Post("paypal/capture-order")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Capture a PayPal order for a plan" })
  async capturePaypalOrder(
    @CurrentUser() user: any,
    @Body("invoiceId") invoiceId: string,
    @Body("orderId") orderId: string
  ) {
    return this.billingService.capturePaypalPlanOrder(user.tenantId, invoiceId, orderId);
  }

  @Post("invoices/:id/pay")
  @UseGuards(JwtAuthGuard)
  @RequirePermissions(PERMISSIONS.CONFIG_SYSTEM)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Mark invoice as paid" })
  async payInvoice(
    @CurrentUser() user: any,
    @Param("id") id: string,
    @Body("externalId") externalId?: string
  ) {
    return this.billingService.markInvoiceAsPaid(id, externalId, user);
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post("webhook")
  @ApiOperation({ summary: "Payment gateway webhook (HMAC signed)" })
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers("x-billing-signature") signature?: string,
    @Body() payload?: any,
  ) {
    return this.billingService.processWebhook(payload, {
      rawBody: req.rawBody,
      signature,
    });
  }
}
