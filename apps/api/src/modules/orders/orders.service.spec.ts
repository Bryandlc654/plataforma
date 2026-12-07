import { BadRequestException } from "@nestjs/common";
import { EXPIRED_ORDER_NOTE, ONLINE_ORDER_TTL_MINUTES, OrdersService } from "./orders.service";

function makePrisma(overrides: any = {}) {
  const prisma: any = {
    order: {
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      create: jest.fn().mockResolvedValue({ id: "new" }),
    },
    product: {
      findMany: jest.fn().mockResolvedValue([{ id: "p1", name: "Camisa", price: 10, stock: 5 }]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    coupon: {
      findUnique: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    tenant: {
      findUnique: jest.fn().mockResolvedValue({ settings: {} }),
    },
    ...overrides,
  };
  prisma.$transaction = jest.fn((fn: any) => fn(prisma));
  return prisma;
}

const service = (prisma: any) => new OrdersService(prisma, {} as any, {} as any);

describe("OrdersService.releaseExpiredOnlineOrders", () => {
  it("cancela pedidos en línea vencidos y devuelve stock y uso del cupón", async () => {
    const prisma = makePrisma();
    prisma.order.findMany.mockResolvedValue([{ id: "o1" }]);
    prisma.order.findUnique.mockResolvedValue({ id: "o1", tenantId: "t1", notes: null, couponCode: "DESC10", items: [{ productId: "p1", quantity: 2 }] });
    prisma.order.updateMany.mockResolvedValueOnce({ count: 0 }); // pedidos de Food esperando pago

    const now = new Date("2026-11-11T12:00:00Z");
    const released = await service(prisma).releaseExpiredOnlineOrders(now);

    expect(released).toBe(1);
    const where = prisma.order.findMany.mock.calls[0][0].where;
    expect(where.status).toBe("pending");
    expect(where.paidAt).toBeNull();
    expect(where.source).toEqual({ not: "food" });
    expect(where.paymentMethod).toEqual({ in: ["paypal", "payphone"] });
    expect(where.createdAt.lt.getTime()).toBe(now.getTime() - ONLINE_ORDER_TTL_MINUTES * 60_000);
    expect(prisma.order.updateMany).toHaveBeenCalledWith({ where: { id: "o1", status: "pending", paidAt: null }, data: { status: "cancelled", notes: EXPIRED_ORDER_NOTE } });
    expect(prisma.product.updateMany).toHaveBeenCalledWith({ where: { id: "p1", tenantId: "t1" }, data: { stock: { increment: 2 } } });
    expect(prisma.coupon.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { usedCount: { decrement: 1 } } }));
  });

  it("no devuelve stock si otra instancia ya liberó el pedido (o se pagó)", async () => {
    const prisma = makePrisma();
    prisma.order.findMany.mockResolvedValue([{ id: "o1" }]);
    prisma.order.findUnique.mockResolvedValue({ id: "o1", tenantId: "t1", items: [{ productId: "p1", quantity: 2 }] });
    prisma.order.updateMany.mockResolvedValue({ count: 0 });

    expect(await service(prisma).releaseExpiredOnlineOrders()).toBe(0);
    expect(prisma.product.updateMany).not.toHaveBeenCalled();
  });
});

describe("OrdersService.releaseExpiredOnlineOrders (Klibix Food)", () => {
  it("cancela los pedidos del menú que nunca se pagaron en línea", async () => {
    const prisma = makePrisma();
    const now = new Date("2026-11-11T12:00:00Z");
    expect(await service(prisma).releaseExpiredOnlineOrders(now)).toBe(1);
    const call = prisma.order.updateMany.mock.calls[0][0];
    expect(call.where).toMatchObject({ source: "food", status: "awaiting_payment" });
    expect(call.data).toEqual({ status: "cancelled" });
  });
});

describe("OrdersService.create", () => {
  it("un cupón fijo mayor que el total no deja el pedido en negativo", async () => {
    const prisma = makePrisma();
    prisma.coupon.findUnique.mockResolvedValue({ id: "c1", isActive: true, type: "fixed", value: 100, maxUses: null, usedCount: 0 });
    await service(prisma).create("t1", { items: [{ productId: "p1", quantity: 1 }], couponCode: "GRANDE" });
    expect(prisma.order.create.mock.calls[0][0].data.totalAmount).toBe(0);
  });

  it("rechaza el cupón si se agotó entre la validación y la reserva (carrera)", async () => {
    const prisma = makePrisma();
    prisma.coupon.findUnique.mockResolvedValue({ id: "c1", isActive: true, type: "percentage", value: 10, maxUses: 1, usedCount: 0 });
    prisma.coupon.updateMany.mockResolvedValue({ count: 0 });
    await expect(service(prisma).create("t1", { items: [{ productId: "p1", quantity: 1 }], couponCode: "UNO" })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.coupon.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "c1", usedCount: { lt: 1 } } }));
  });
});

describe("OrdersService.create (envío y moneda)", () => {
  const shippingSettings = {
    currency: "EUR",
    shipping: {
      delivery: { enabled: true, fee: 3, freeFrom: 50, zones: [{ id: "norte", name: "Norte", fee: 4 }, { id: "sur", name: "Sur", fee: 6 }] },
      pickup: { enabled: true, address: "Av. Siempre Viva 123" },
    },
  };

  it("suma la tarifa de la zona elegida al total y guarda la dirección aparte de las notas", async () => {
    const prisma = makePrisma();
    prisma.tenant.findUnique.mockResolvedValue({ settings: shippingSettings });
    await service(prisma).create("t1", {
      items: [{ productId: "p1", quantity: 2 }],
      notes: "Tocar el timbre",
      shipping: { fulfillment: "delivery", shippingZoneId: "sur", address: "Calle 1", city: "Quito", addressReference: "Casa azul" },
    });
    const data = prisma.order.create.mock.calls[0][0].data;
    expect(data.totalAmount).toBe(26);
    expect(data.deliveryFee).toBe(6);
    expect(data.fulfillment).toBe("delivery");
    expect(data.deliveryAddress).toBe("Calle 1, Quito, Sur\nReferencia: Casa azul");
    expect(data.notes).toBe("Tocar el timbre");
    expect(data.currency).toBe("EUR");
  });

  it("no cobra envío desde el monto de envío gratis (después del cupón)", async () => {
    const prisma = makePrisma();
    prisma.tenant.findUnique.mockResolvedValue({ settings: shippingSettings });
    prisma.product.findMany.mockResolvedValue([{ id: "p1", name: "Camisa", price: 30, stock: 5 }]);
    await service(prisma).create("t1", { items: [{ productId: "p1", quantity: 2 }], shipping: { fulfillment: "delivery", shippingZoneId: "norte", address: "Calle 1" } });
    expect(prisma.order.create.mock.calls[0][0].data.deliveryFee).toBe(0);
    expect(prisma.order.create.mock.calls[0][0].data.totalAmount).toBe(60);

    prisma.coupon.findUnique.mockResolvedValue({ id: "c1", isActive: true, type: "fixed", value: 15, maxUses: null, usedCount: 0 });
    await service(prisma).create("t1", { items: [{ productId: "p1", quantity: 2 }], couponCode: "MENOS15", shipping: { fulfillment: "delivery", shippingZoneId: "norte", address: "Calle 1" } });
    // 60 - 15 = 45 < 50: vuelve a pagar el envío de su zona.
    expect(prisma.order.create.mock.calls[1][0].data.totalAmount).toBe(49);
  });

  it("retiro en tienda no cobra envío y guarda el punto de retiro", async () => {
    const prisma = makePrisma();
    prisma.tenant.findUnique.mockResolvedValue({ settings: shippingSettings });
    await service(prisma).create("t1", { items: [{ productId: "p1", quantity: 1 }], shipping: { fulfillment: "pickup" } });
    const data = prisma.order.create.mock.calls[0][0].data;
    expect(data.deliveryFee).toBe(0);
    expect(data.totalAmount).toBe(10);
    expect(data.deliveryAddress).toBe("Retiro en tienda: Av. Siempre Viva 123");
  });

  it("rechaza el pedido sin zona o sin dirección, antes de tocar el stock", async () => {
    const prisma = makePrisma();
    prisma.tenant.findUnique.mockResolvedValue({ settings: shippingSettings });
    await expect(service(prisma).create("t1", { items: [{ productId: "p1", quantity: 1 }], shipping: { fulfillment: "delivery", address: "Calle 1" } })).rejects.toBeInstanceOf(BadRequestException);
    await expect(service(prisma).create("t1", { items: [{ productId: "p1", quantity: 1 }], shipping: { fulfillment: "delivery", shippingZoneId: "norte" } })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.product.updateMany).not.toHaveBeenCalled();
  });

  it("sin configuración de envíos funciona como antes: domicilio sin costo y USD", async () => {
    const prisma = makePrisma();
    await service(prisma).create("t1", { items: [{ productId: "p1", quantity: 1 }], shipping: { address: "Calle 1" } });
    const data = prisma.order.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ totalAmount: 10, deliveryFee: 0, fulfillment: "delivery", currency: "USD" });
  });
});

describe("OrdersService.notifyOrder", () => {
  function setup(order: any) {
    const prisma: any = makePrisma({
      site: { findFirst: jest.fn().mockResolvedValue({ name: "Mi Tienda", subdomain: "mitienda", domain: null }) },
      tenant: { findUnique: jest.fn().mockResolvedValue({ name: "Negocio" }) },
      userTenant: { findMany: jest.fn().mockResolvedValue([{ user: { email: "duena@ejemplo.com" } }]) },
    });
    prisma.order.findUnique.mockResolvedValue(order);
    const email = { sendOrderNotificationEmail: jest.fn().mockResolvedValue(undefined), sendNewOrderToMerchantEmail: jest.fn().mockResolvedValue(undefined) };
    const push = { sendPushNotificationToTenant: jest.fn().mockResolvedValue(undefined) };
    const config = { get: jest.fn().mockReturnValue(undefined) };
    return { svc: new OrdersService(prisma, email as any, config as any, push as any), email, push };
  }
  const baseOrder = { id: "abcdef12-0000", tenantId: "t1", source: "shop", status: "pending", totalAmount: 26, discount: 0, deliveryFee: 6, currency: "USD", paymentMethod: "cod", customerName: "Ana", customerEmail: "ana@ejemplo.com", items: [{ quantity: 2, price: 10, product: { name: "Camisa" } }] };

  it("avisa al comprador y al dueño (correo y push)", async () => {
    const { svc, email, push } = setup(baseOrder);
    await svc.notifyOrder("abcdef12-0000");
    expect(email.sendOrderNotificationEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "ana@ejemplo.com", deliveryFee: "6" }));
    expect(email.sendNewOrderToMerchantEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "duena@ejemplo.com", paid: false }));
    expect(push.sendPushNotificationToTenant).toHaveBeenCalledWith("t1", "¡Nuevo pedido!", expect.any(String), expect.any(Object));
  });

  it("avisa al dueño aunque el comprador no haya dejado correo", async () => {
    const { svc, email } = setup({ ...baseOrder, customerEmail: null });
    await svc.notifyOrder("abcdef12-0000");
    expect(email.sendOrderNotificationEmail).not.toHaveBeenCalled();
    expect(email.sendNewOrderToMerchantEmail).toHaveBeenCalled();
  });

  it("no lanza error si falla el correo", async () => {
    const { svc, email, push } = setup(baseOrder);
    email.sendNewOrderToMerchantEmail.mockRejectedValue(new Error("SMTP caído"));
    await expect(svc.notifyOrder("abcdef12-0000")).resolves.toBeUndefined();
    expect(push.sendPushNotificationToTenant).toHaveBeenCalled();
  });
});
