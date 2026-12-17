import { Injectable, NotFoundException, BadRequestException, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { NotificationsService } from "../notifications/notifications.service";
import { readTenantPaymentGateway } from "../payments/tenant-payment-gateway";
import { currencySymbol, quoteShipping, readShippingSettings, storeCurrency, type ShippingRequest } from "./shipping";

/** Métodos de pago en línea: el pedido reserva stock y cupón hasta que se paga o vence. */
export const ONLINE_PAYMENT_METHODS = ["paypal", "payphone"];
/** Minutos que un pedido en línea sin pagar mantiene reservado el stock. */
export const ONLINE_ORDER_TTL_MINUTES = 60;
const EXPIRY_SWEEP_MS = 5 * 60 * 1000;
/** Estado de un pedido del menú (Klibix Food) que espera el pago en línea; la cocina aún no lo ve. */
export const FOOD_AWAITING_PAYMENT = "awaiting_payment";
export const EXPIRED_ORDER_NOTE = "Cancelado automáticamente: el pago en línea no se completó a tiempo.";

/** Lanza un error claro si el cupón no se puede usar ahora (el monto mínimo se revisa aparte). */
export function assertCouponUsable(coupon: any): asserts coupon {
  if (!coupon) throw new BadRequestException("No encontramos ese cupón. Revisa el código");
  if (!coupon.isActive) throw new BadRequestException("Este cupón no está disponible en este momento");
  const now = new Date();
  if (coupon.startsAt && new Date(coupon.startsAt) > now) throw new BadRequestException("Este cupón todavía no está vigente");
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) throw new BadRequestException("Este cupón ya venció");
  if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) throw new BadRequestException("Este cupón ya se usó el máximo de veces");
}

/** Descuento de un cupón sobre un subtotal: nunca negativo ni mayor que el subtotal. */
export function couponDiscount(coupon: any, subtotal: number, currency = "USD"): number {
  const min = coupon.minAmount != null ? Number(coupon.minAmount) : 0;
  if (min > 0 && subtotal < min) {
    throw new BadRequestException(`Este cupón es válido en compras desde ${currencySymbol(currency)}${min.toFixed(2)}`);
  }
  const raw = coupon.type === "percentage" ? (subtotal * Number(coupon.value)) / 100 : Number(coupon.value);
  return Math.round(Math.min(Math.max(raw, 0), subtotal) * 100) / 100;
}

/**
 * Estados de un pedido de la tienda y a cuáles puede pasar desde el panel.
 * El pago se lleva aparte en paidAt: un pedido "enviado" puede estar pagado o por cobrar.
 */
export const SHOP_ORDER_TRANSITIONS: Record<string, string[]> = {
  pending: ["paid", "shipped", "delivered", "cancelled"],
  paid: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

/** Explica en lenguaje simple por qué un cambio de estado no se puede hacer (o null si se puede). */
export function shopTransitionError(from: string, to: string): string | null {
  if (!(to in SHOP_ORDER_TRANSITIONS)) return "Estado de pedido inválido";
  if (from === to) return null;
  if (from === "cancelled") return "Este pedido está cancelado y ya no se puede cambiar";
  if (from === "delivered") return "Este pedido ya fue entregado y no se puede cambiar";
  if (!(SHOP_ORDER_TRANSITIONS[from] || []).includes(to)) return "Ese cambio de estado no es posible para este pedido";
  return null;
}

export interface CreateOrderInput {
  items: Array<{ productId: string; quantity: number; variantId?: string }>;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  couponCode?: string;
  notes?: string;
  paymentMethod?: string;
  /** Pedidos de la tienda pública: forma de entrega y dirección. Sin esto no se cobra envío. */
  shipping?: ShippingRequest;
}

type StockLine = { productId: string; quantity: number; variantId?: string | null; variantTitle?: string | null };

/** Reserva stock de forma atómica y condicional (evita sobreventa). False si ya no alcanza. */
export async function takeStock(tx: any, tenantId: string, item: StockLine): Promise<boolean> {
  if (item.variantId) {
    const v = await tx.productVariant.updateMany({
      where: { id: item.variantId, productId: item.productId, stock: { gte: item.quantity } },
      data: { stock: { decrement: item.quantity } },
    });
    if (v.count === 0) return false;
  }
  const res = await tx.product.updateMany({
    where: { id: item.productId, tenantId, stock: { gte: item.quantity } },
    data: { stock: { decrement: item.quantity } },
  });
  return res.count > 0;
}

/** Devuelve el stock de una línea de pedido. Si su variante ya no existe no hay a dónde devolverlo. */
export async function returnStock(tx: any, tenantId: string, item: StockLine): Promise<void> {
  if (item.variantId) {
    const v = await tx.productVariant.updateMany({
      where: { id: item.variantId, productId: item.productId, isActive: true },
      data: { stock: { increment: item.quantity } },
    });
    if (v.count === 0) return;
  } else if (item.variantTitle) {
    return;
  }
  await tx.product.updateMany({ where: { id: item.productId, tenantId }, data: { stock: { increment: item.quantity } } });
}

const SHOP_VARIANTS = { where: { isActive: true }, orderBy: { sortOrder: "asc" } } as const;

@Injectable()
export class OrdersService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrdersService.name);
  private sweepTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private configService: ConfigService,
    private notifications?: NotificationsService,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === "test") return;
    this.sweepTimer = setInterval(() => {
      this.releaseExpiredOnlineOrders().catch((err) => this.logger.warn(`Liberación de pedidos vencidos falló: ${err?.message}`));
    }, EXPIRY_SWEEP_MS);
    this.sweepTimer.unref?.();
  }

  onModuleDestroy() {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }

  /**
   * Cancela los pedidos en línea que no se pagaron a tiempo y devuelve su stock y el uso
   * del cupón. Sin esto, crear pedidos sin pagar dejaba la tienda sin stock ni cupones.
   * Es seguro con varias instancias: cada pedido se "reclama" con un update condicional.
   */
  async releaseExpiredOnlineOrders(now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - ONLINE_ORDER_TTL_MINUTES * 60 * 1000);

    // Menú de Klibix Food: los pedidos que esperan el pago en línea no reservan stock; solo se cancelan.
    const food = await this.prisma.order.updateMany({
      where: { source: "food", status: FOOD_AWAITING_PAYMENT, createdAt: { lt: cutoff } },
      data: { status: "cancelled" },
    });

    const stale = await this.prisma.order.findMany({
      where: {
        source: { not: "food" },
        status: "pending",
        paidAt: null,
        paymentMethod: { in: ONLINE_PAYMENT_METHODS },
        createdAt: { lt: cutoff },
      },
      select: { id: true },
      take: 200,
    });
    let released = 0;
    for (const { id } of stale) {
      if (await this.releaseOrder(id, EXPIRED_ORDER_NOTE)) released++;
    }
    if (released + food.count > 0) this.logger.log(`Pedidos en línea vencidos liberados: ${released + food.count}`);
    return released + food.count;
  }

  /**
   * Cancela un pedido en línea pendiente de pago y devuelve su stock y el uso del cupón.
   * Es seguro con varias instancias: el pedido se "reclama" con un update condicional.
   */
  async releaseOrder(id: string, note = "Cancelado: no se pudo iniciar el pago en línea."): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) return false;
      const claimed = await tx.order.updateMany({
        where: { id, status: "pending", paidAt: null },
        data: { status: "cancelled", notes: order.notes ? `${order.notes}
${note}` : note },
      });
      if (claimed.count === 0) return false; // otra instancia ya lo liberó, o se pagó
      for (const item of order.items) {
        await returnStock(tx, order.tenantId, item);
      }
      if (order.couponCode) {
        await tx.coupon.updateMany({
          where: { tenantId: order.tenantId, code: order.couponCode, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }
      return true;
    });
  }

  /**
   * Vuelve a reservar el stock de un pedido que se canceló por vencimiento pero cuyo pago
   * llegó después (Payphone cobra antes de confirmar). Devuelve false si ya no hay stock.
   */
  async reReserveStock(orderId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
      if (!order) return false;
      for (const item of order.items) {
        if (item.variantTitle && !item.variantId) throw new BadRequestException("SIN_STOCK"); // la variante se borró
        if (!(await takeStock(tx, order.tenantId, item))) throw new BadRequestException("SIN_STOCK");
      }
      return true;
    }).catch((err) => {
      if (err instanceof BadRequestException && err.message === "SIN_STOCK") return false;
      throw err;
    });
  }

  async create(tenantId: string, dto: CreateOrderInput) {
    let coupon: any = null;
    const couponCode = dto.couponCode ? String(dto.couponCode).trim().toUpperCase() : "";
    if (couponCode) {
      coupon = await this.prisma.coupon.findUnique({
        where: { tenantId_code: { tenantId, code: couponCode } },
      });
      assertCouponUsable(coupon);
    }

    // Batch-fetch products scoped to the tenant (evita IDOR cross-tenant)
    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, tenantId },
      include: { shopVariants: SHOP_VARIANTS },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    const orderItems: { productId: string; quantity: number; price: any; total: number; variantId?: string; variantTitle?: string }[] = [];
    let total = 0;

    for (const item of dto.items) {
      const product = productMap.get(item.productId);
      // Mensajes para el comprador: pueden tener en el carrito algo que se agotó o se ocultó.
      if (!product || product.isActive === false) {
        throw new BadRequestException("Un producto de tu carrito ya no está disponible. Quítalo e inténtalo de nuevo.");
      }
      const variants = product.shopVariants || [];
      const variant = item.variantId ? variants.find((v) => v.id === item.variantId) : undefined;
      if (item.variantId && !variant) {
        throw new BadRequestException(`La opción elegida de ${product.name} ya no está disponible. Quítala e inténtalo de nuevo.`);
      }
      if (variants.length && !variant) {
        throw new BadRequestException(`Elige una opción de ${product.name} (por ejemplo, talla o color).`);
      }
      const label = variant ? `${product.name} (${variant.title})` : product.name;
      const stock = variant ? variant.stock : product.stock;
      if (stock < item.quantity) {
        throw new BadRequestException(
          stock > 0
            ? `Solo quedan ${stock} unidades de ${label}. Ajusta la cantidad.`
            : `${label} se agotó. Quítalo del carrito para continuar.`,
        );
      }

      const price = variant?.price ?? product.price;
      const itemTotal = Math.round(Number(price) * item.quantity * 100) / 100;
      total += itemTotal;
      orderItems.push({
        productId: product.id, quantity: item.quantity, price, total: itemTotal,
        ...(variant ? { variantId: variant.id, variantTitle: variant.title } : {}),
      });
    }

    // Entrega y moneda salen de la configuración de la tienda, nunca del navegador.
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
    const discount = coupon ? couponDiscount(coupon, total, storeCurrency(tenant?.settings)) : 0;
    const shipping = dto.shipping ? quoteShipping(readShippingSettings(tenant?.settings), dto.shipping, total - discount) : null;
    const deliveryFee = shipping?.fee || 0;

    return this.prisma.$transaction(async (tx) => {
      // Decremento atómico y condicional del stock (evita sobreventa)
      for (const item of dto.items) {
        if (!(await takeStock(tx, tenantId, item))) {
          throw new BadRequestException("Otro cliente acaba de comprar las últimas unidades. Revisa tu carrito.");
        }
      }

      if (coupon) {
        // Incremento condicional: dos pedidos simultáneos no pueden superar maxUses.
        const used = await tx.coupon.updateMany({
          where: { id: coupon.id, ...(coupon.maxUses ? { usedCount: { lt: coupon.maxUses } } : {}) },
          data: { usedCount: { increment: 1 } },
        });
        if (used.count === 0) throw new BadRequestException("Este cupón ya se usó el máximo de veces");
      }

      return tx.order.create({
        data: {
          tenantId,
          totalAmount: Math.round((total - discount + deliveryFee) * 100) / 100,
          currency: storeCurrency(tenant?.settings),
          customerName: dto.customerName,
          customerEmail: dto.customerEmail,
          customerPhone: dto.customerPhone,
          couponCode: coupon ? couponCode : undefined,
          discount,
          notes: dto.notes,
          paymentMethod: dto.paymentMethod || "cod",
          ...(shipping ? { fulfillment: shipping.fulfillment, deliveryAddress: shipping.deliveryAddress, deliveryFee } : {}),
          items: { create: orderItems },
        },
        include: { items: { include: { product: true } } },
      });
    });
  }

  /** Pedidos del panel, por páginas. `q` busca por cliente, contacto o número de pedido en todo el historial. */
  async findAll(tenantId: string, status?: string, opts: { q?: string; skip?: number; take?: number } = {}) {
    const where: any = { tenantId };
    if (status) where.status = status;
    const q = String(opts.q || "").trim().replace(/^#/, "").slice(0, 80);
    if (q) {
      where.OR = [
        { id: { startsWith: q.toLowerCase() } },
        ...["customerName", "customerEmail", "customerPhone"].map((f) => ({ [f]: { contains: q } })),
      ];
    }
    return this.prisma.order.findMany({
      where,
      include: { items: { include: { product: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: Math.max(0, Math.floor(Number(opts.skip) || 0)),
      take: Math.min(500, Math.max(1, Math.floor(Number(opts.take) || 200))),
    });
  }

  async findById(id: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      include: { items: { include: { product: true } } },
    });
    if (!order) throw new NotFoundException("Order not found");
    return order;
  }

  private async assertExists(id: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, tenantId },
      select: { id: true },
    });
    if (!order) throw new NotFoundException("Order not found");
  }

  async updateStatus(id: string, tenantId: string, status: string, trackingCode?: unknown) {
    const next = String(status || "").trim().toLowerCase();
    const prev = await this.prisma.order.findFirst({
      where: { id, tenantId },
      select: { status: true, source: true, paidAt: true, paymentMethod: true },
    });
    if (!prev) throw new NotFoundException("Pedido no encontrado");
    if (prev.source === "food") throw new BadRequestException("Los pedidos del menú se gestionan desde el tablero de pedidos de Food");
    const problem = shopTransitionError(prev.status, next);
    if (problem) throw new BadRequestException(problem);
    if (prev.status === next) return this.findById(id, tenantId);

    if (next === "cancelled") {
      await this.cancelByMerchant(id, tenantId);
    } else {
      const data: any = { status: next };
      if (next === "shipped" && typeof trackingCode === "string" && trackingCode.trim()) data.trackingCode = trackingCode.trim().slice(0, 190);
      // Pagado a mano, o entregado contra entrega (se cobró al entregar): queda registrado el pago.
      if (!prev.paidAt && (next === "paid" || (next === "delivered" && prev.paymentMethod === "cod"))) data.paidAt = new Date();
      // Condicional: si otra pestaña lo cambió entre medio, no se pisa.
      const res = await this.prisma.order.updateMany({ where: { id, tenantId, status: prev.status }, data });
      if (res.count === 0) throw new BadRequestException("El pedido cambió mientras tanto. Actualiza la página e inténtalo de nuevo.");
    }

    if (next === "paid") await this.notifyPaid(id).catch(() => undefined);
    if (next === "shipped" || next === "cancelled") await this.notifyStatus(id, next).catch(() => undefined);
    return this.findById(id, tenantId);
  }

  /** Cancelación desde el panel: devuelve el stock y el uso del cupón una sola vez. */
  private async cancelByMerchant(id: string, tenantId: string) {
    await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id, tenantId }, include: { items: true } });
      if (!order) throw new NotFoundException("Pedido no encontrado");
      const claimed = await tx.order.updateMany({
        where: { id, tenantId, status: { in: ["pending", "paid", "shipped"] } },
        data: { status: "cancelled" },
      });
      if (claimed.count === 0) throw new BadRequestException("El pedido cambió mientras tanto. Actualiza la página e inténtalo de nuevo.");
      for (const item of order.items) {
        await returnStock(tx, tenantId, item);
      }
      if (order.couponCode) {
        await tx.coupon.updateMany({
          where: { tenantId, code: order.couponCode, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }
    });
  }

  /** Avisa al comprador que su pedido salió (o está listo para retirar) o que se canceló. */
  private async notifyStatus(id: string, status: "shipped" | "cancelled") {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order || order.source === "food" || !order.customerEmail) return;
    const site = await this.prisma.site.findFirst({
      where: { tenantId: order.tenantId, isPublished: true, deletedAt: null },
      select: { name: true },
    });
    const tenant = site ? null : await this.prisma.tenant.findUnique({ where: { id: order.tenantId }, select: { name: true } });
    await this.emailService.sendOrderStatusEmail({
      to: order.customerEmail,
      customerName: order.customerName || "Cliente",
      siteName: site?.name || tenant?.name || "Mi tienda",
      orderId: order.id,
      status,
      fulfillment: order.fulfillment,
      paid: !!order.paidAt,
      paymentMethod: order.paymentMethod || "cod",
      trackingCode: order.trackingCode,
    });
  }

  async markPaid(id: string, tenantId: string) {
    const order = await this.prisma.order.findFirst({ where: { id, tenantId }, select: { status: true, paidAt: true } });
    if (!order) throw new NotFoundException("Pedido no encontrado");
    if (order.status === "cancelled") throw new BadRequestException("Este pedido está cancelado y ya no se puede cambiar");
    if (order.paidAt) return this.findById(id, tenantId);
    // Registra el cobro sin retroceder el estado de un pedido ya enviado o entregado.
    await this.prisma.order.update({
      where: { id },
      data: { paidAt: new Date(), ...(order.status === "pending" ? { status: "paid" } : {}) },
    });
    await this.notifyPaid(id).catch(() => undefined);
    return this.findById(id, tenantId);
  }

  /**
   * Carrito público: precio, stock y disponibilidad actuales de lo guardado en el navegador,
   * para que el comprador vea lo mismo que se le va a cobrar. Cada línea es un id de producto
   * o "producto:variante"; la respuesta usa el mismo id.
   */
  async cartSnapshot(tenantId: string, rawIds: unknown[]) {
    const ids = Array.from(new Set(rawIds.map((v) => String(v || "").slice(0, 130)).filter(Boolean))).slice(0, 50);
    if (!ids.length) return { items: [] };
    const products = await this.prisma.product.findMany({
      where: { tenantId, id: { in: Array.from(new Set(ids.map((id) => id.split(":")[0]))) } },
      select: { id: true, name: true, price: true, stock: true, isActive: true, shopVariants: SHOP_VARIANTS },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    return {
      items: ids.map((id) => {
        const [productId, variantId] = id.split(":");
        const p = byId.get(productId);
        if (!p || !p.isActive) return { id, available: false, stock: 0 };
        const variants = p.shopVariants || [];
        const v = variantId ? variants.find((x) => x.id === variantId) : undefined;
        // Se borró la variante, o el producto ahora exige elegir una.
        if (variantId ? !v : variants.length > 0) return { id, available: false, stock: 0, name: p.name };
        const stock = Math.max(0, v ? v.stock : p.stock);
        return { id, available: stock > 0, soldOut: stock <= 0, name: p.name, ...(v ? { variantTitle: v.title } : {}), price: Number(v?.price ?? p.price), stock };
      }),
    };
  }

  /**
   * Checkout público: valida un cupón para mostrar el descuento antes de comprar.
   * El descuento definitivo se vuelve a calcular al crear el pedido.
   */
  async quoteCoupon(tenantId: string, code: string, subtotal: number) {
    const clean = String(code || "").trim().toUpperCase().slice(0, 40);
    if (!clean) throw new BadRequestException("Escribe el código del cupón");
    const coupon = await this.prisma.coupon.findUnique({ where: { tenantId_code: { tenantId, code: clean } } });
    assertCouponUsable(coupon);
    const amount = Math.max(0, Number(subtotal) || 0);
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId }, select: { settings: true } });
    const currency = storeCurrency(tenant?.settings);
    return {
      code: clean,
      type: coupon.type === "percentage" ? "percentage" : "fixed",
      value: Number(coupon.value),
      minAmount: coupon.minAmount != null ? Number(coupon.minAmount) : null,
      discount: couponDiscount(coupon, amount, currency),
    };
  }

  /** Pago confirmado a mano desde el panel: solo se le avisa al comprador (el vendedor lo hizo). */
  async notifyPaid(id: string) {
    await this.notifyOrder(id, { customer: true, merchant: false });
  }

  /**
   * Avisa de un pedido nuevo de la tienda: correo al comprador (si dejó correo) y correo +
   * notificación push al dueño del negocio. Se llama cuando el pedido "existe" de verdad:
   * contra entrega al crearse; en línea, cuando el pago se confirma. Nunca lanza error.
   */
  async notifyOrder(id: string, who: { customer: boolean; merchant: boolean } = { customer: true, merchant: true }) {
    try {
      const order = await this.prisma.order.findUnique({
        where: { id },
        include: { items: { include: { product: true } } },
      });
      if (!order || order.source === "food") return;

      const [site, tenant] = await Promise.all([
        this.prisma.site.findFirst({
          where: { tenantId: order.tenantId, isPublished: true, deletedAt: null },
          select: { name: true, subdomain: true, domain: true },
        }),
        this.prisma.tenant.findUnique({ where: { id: order.tenantId }, select: { name: true, settings: true } }),
      ]);
      const storeName = site?.name || tenant?.name || "Mi tienda";
      const apiBase =
        this.configService.get<string>("PUBLIC_API_URL") ||
        this.configService.get<string>("API_URL") ||
        process.env.NEXT_PUBLIC_API_URL ||
        "https://plataforma-api-rkav7vkxia-uc.a.run.app";
      const storeUrl = site?.domain ? `https://${site.domain}` : site?.subdomain ? `${apiBase}/p/${site.subdomain}` : "";
      const isPaid = order.status === "paid";
      const currency = order.currency || "USD";
      const items = order.items.map((i) => ({ name: `${i.product?.name || "Producto"}${i.variantTitle ? ` (${i.variantTitle})` : ""}`, quantity: i.quantity, price: Number(i.price) }));
      const shortId = String(order.id).slice(0, 8).toUpperCase();

      if (who.customer && order.customerEmail) {
        await this.emailService
          .sendOrderNotificationEmail({
            to: order.customerEmail,
            customerName: order.customerName || "Cliente",
            siteName: storeName,
            orderId: order.id,
            orderUrl: storeUrl,
            total: String(order.totalAmount),
            discount: String(order.discount || 0),
            deliveryFee: String(order.deliveryFee || 0),
            fulfillment: order.fulfillment,
            deliveryAddress: order.deliveryAddress,
            currency,
            paymentMethod: order.paymentMethod || "cod",
            status: isPaid ? "paid" : order.status,
            transferInstructions: order.paymentMethod === "transfer" ? readTenantPaymentGateway(tenant?.settings).transfer.instructions : undefined,
            items,
          })
          .catch((err) => this.logger.warn(`Correo al comprador del pedido ${shortId} falló: ${err?.message}`));
      }

      if (who.merchant) {
        const owners = await this.prisma.userTenant.findMany({
          where: { tenantId: order.tenantId, isOwner: true },
          select: { user: { select: { email: true } } },
        });
        const emails = Array.from(new Set(owners.map((o: any) => o.user?.email).filter(Boolean))) as string[];
        const frontend = this.configService.get<string>("FRONTEND_URL") || "https://klibix.com";
        for (const to of emails) {
          await this.emailService
            .sendNewOrderToMerchantEmail({
              to,
              storeName,
              orderId: order.id,
              dashboardUrl: `${frontend.replace(/\/$/, "")}/dashboard/ecommerce`,
              customerName: order.customerName || "Cliente",
              customerPhone: order.customerPhone,
              customerEmail: order.customerEmail,
              total: String(order.totalAmount),
              discount: String(order.discount || 0),
              deliveryFee: String(order.deliveryFee || 0),
              fulfillment: order.fulfillment,
              deliveryAddress: order.deliveryAddress,
              notes: order.notes,
              currency,
              paymentMethod: order.paymentMethod || "cod",
              paid: isPaid,
              items,
            })
            .catch((err) => this.logger.warn(`Correo al vendedor del pedido ${shortId} falló: ${err?.message}`));
        }
        await this.notifications
          ?.sendPushNotificationToTenant(
            order.tenantId,
            isPaid ? "¡Nueva venta pagada!" : "¡Nuevo pedido!",
            `${order.customerName || "Un cliente"} · ${Number(order.totalAmount).toFixed(2)} ${currency}`,
            { url: "/ecommerce", orderId: order.id },
          )
          .catch(() => undefined);
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar del pedido ${id}: ${err?.message}`);
    }
  }

  async remove(id: string, tenantId: string) {
    await this.assertExists(id, tenantId);
    return this.prisma.order.delete({ where: { id } });
  }
}
