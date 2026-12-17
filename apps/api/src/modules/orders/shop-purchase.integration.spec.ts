import { PrismaClient } from "@prisma/client";
import { randomUUID } from "crypto";
import { ProductsService } from "../products/products.service";
import { checkoutOrderInput, parseCheckoutItems } from "./checkout-input";
import { ONLINE_ORDER_TTL_MINUTES, OrdersService } from "./orders.service";

/**
 * Compra completa contra MySQL de verdad: la sobreventa y la concurrencia no se pueden probar
 * con una base simulada. Solo corre con TEST_DATABASE_URL: `npm run test:shop-db -w apps/api`.
 */
const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("Compra en la tienda (MySQL)", () => {
  const tenantId = randomUUID();
  let prisma: PrismaClient;
  let orders: OrdersService;
  let products: ProductsService;
  const emails = {
    sendOrderNotificationEmail: jest.fn().mockResolvedValue(undefined),
    sendNewOrderToMerchantEmail: jest.fn().mockResolvedValue(undefined),
    sendOrderStatusEmail: jest.fn().mockResolvedValue(undefined),
  };

  const buy = (items: any[], extra: any = {}, method: "cod" | "transfer" = "cod") => {
    const body = { customerName: "Ana", customerPhone: "0999999999", customerEmail: "ana@example.com", address: "Calle 1", city: "Quito", items, ...extra };
    return orders.create(tenantId, checkoutOrderInput(body, parseCheckoutItems(body), method));
  };
  const shirt = (name: string, stockM = 3) =>
    products.create(tenantId, {
      name, price: 20,
      shopVariants: [
        { options: [{ name: "Talla", value: "M" }], stock: stockM },
        { options: [{ name: "Talla", value: "L" }], stock: 2, price: 25 },
      ],
    });
  const fresh = (id: string) => products.findById(id, tenantId);

  beforeAll(async () => {
    prisma = new PrismaClient({ datasources: { db: { url: url as string } } });
    await prisma.tenant.create({
      data: {
        id: tenantId, name: "Prueba", slug: tenantId,
        settings: { paymentGateway: { transfer: { enabled: true, instructions: "Banco X 123" } } } as any,
      },
    });
    orders = new OrdersService(prisma as any, emails as any, { get: () => undefined } as any);
    products = new ProductsService(prisma as any);
  }, 30_000);

  afterAll(async () => {
    if (!prisma) return;
    await prisma.order.deleteMany({ where: { tenantId } });
    await prisma.tenant.delete({ where: { id: tenantId } });
    await prisma.$disconnect();
  }, 30_000);

  it("cobra el precio de la variante y descuenta su stock y el del producto", async () => {
    const p = await shirt("Camisa");
    const large = p.shopVariants[1];
    expect(p.stock).toBe(5);
    const order = await buy([{ productId: p.id, variantId: large.id, quantity: 2 }]);
    expect(Number(order.totalAmount)).toBe(50);
    expect(order.items[0]).toMatchObject({ variantTitle: "L", variantId: large.id });
    const after = await fresh(p.id);
    expect(after.stock).toBe(3);
    expect(after.shopVariants.map((v) => v.stock)).toEqual([3, 0]);
  });

  it("no deja comprar sin elegir variante ni con la variante de otro producto", async () => {
    const a = await shirt("Blusa");
    const b = await shirt("Falda");
    await expect(buy([{ productId: a.id, quantity: 1 }])).rejects.toThrow("Elige una opción de Blusa");
    await expect(buy([{ productId: a.id, variantId: b.shopVariants[0].id, quantity: 1 }])).rejects.toThrow("ya no está disponible");
    expect((await fresh(b.id)).stock).toBe(5);
  });

  it("con compradores simultáneos, la última unidad se vende una sola vez", async () => {
    const p = await shirt("Gorra", 1);
    const item = { productId: p.id, variantId: p.shopVariants[0].id, quantity: 1 };
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => buy([item])));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const after = await fresh(p.id);
    expect(after.shopVariants[0].stock).toBe(0);
    expect(after.stock).toBe(2);
  });

  it("un cupón de un solo uso no se puede gastar dos veces a la vez", async () => {
    const p = await products.create(tenantId, { name: "Taza", price: 10, stock: 10 });
    await prisma.coupon.create({ data: { tenantId, code: "UNO", type: "percentage", value: 10, maxUses: 1 } });
    const results = await Promise.allSettled([1, 2, 3].map(() => buy([{ productId: p.id, quantity: 1 }], { couponCode: "UNO" })));
    const ok = results.filter((r) => r.status === "fulfilled") as PromiseFulfilledResult<any>[];
    expect(ok).toHaveLength(1);
    expect(Number(ok[0].value.discount)).toBe(1);
    // Los pedidos rechazados no se quedan con el stock.
    expect((await fresh(p.id)).stock).toBe(9);
  });

  it("transferencia: el comprador recibe los datos de la cuenta; al cancelar vuelve el stock una vez", async () => {
    const p = await shirt("Vestido");
    const order = await buy([{ productId: p.id, variantId: p.shopVariants[0].id, quantity: 2 }], {}, "transfer");
    await orders.notifyOrder(order.id);
    expect(emails.sendOrderNotificationEmail).toHaveBeenLastCalledWith(expect.objectContaining({
      paymentMethod: "transfer", transferInstructions: "Banco X 123", items: [expect.objectContaining({ name: "Vestido (M)" })],
    }));
    expect((await fresh(p.id)).stock).toBe(3);
    await orders.updateStatus(order.id, tenantId, "cancelled");
    await orders.updateStatus(order.id, tenantId, "cancelled");
    const after = await fresh(p.id);
    expect(after.stock).toBe(5);
    expect(after.shopVariants[0].stock).toBe(3);
  });

  it("libera el stock de un pago en línea abandonado, pero no el de una transferencia", async () => {
    const p = await shirt("Abrigo");
    const item = { productId: p.id, variantId: p.shopVariants[0].id, quantity: 1 };
    const online = await orders.create(tenantId, { items: [item], paymentMethod: "payphone" });
    const transfer = await buy([item], {}, "transfer");
    await prisma.order.updateMany({ where: { id: { in: [online.id, transfer.id] } }, data: { createdAt: new Date(Date.now() - (ONLINE_ORDER_TTL_MINUTES + 5) * 60_000) } });
    await orders.releaseExpiredOnlineOrders();
    expect((await orders.findById(online.id, tenantId)).status).toBe("cancelled");
    expect((await orders.findById(transfer.id, tenantId)).status).toBe("pending");
    expect((await fresh(p.id)).shopVariants[0].stock).toBe(2);
  });

  it("borrar una variante conserva su nombre en los pedidos y no descuadra el stock al cancelar", async () => {
    const p = await shirt("Pantalón");
    const order = await buy([{ productId: p.id, variantId: p.shopVariants[0].id, quantity: 1 }]);
    const { id, options, stock } = p.shopVariants[1];
    await products.update(p.id, tenantId, { shopVariants: [{ id, options, stock }] });
    expect((await orders.findById(order.id, tenantId)).items[0]).toMatchObject({ variantId: null, variantTitle: "M" });
    await orders.updateStatus(order.id, tenantId, "cancelled");
    expect((await fresh(p.id)).stock).toBe(2);
  });

  it("el carrito refleja precio y stock de cada variante", async () => {
    const p = await shirt("Medias");
    const [m, l] = p.shopVariants;
    const { items } = await orders.cartSnapshot(tenantId, [`${p.id}:${m.id}`, `${p.id}:${l.id}`, p.id, `${p.id}:otra`]);
    expect(items[0]).toMatchObject({ available: true, price: 20, stock: 3, variantTitle: "M" });
    expect(items[1]).toMatchObject({ available: true, price: 25, stock: 2, variantTitle: "L" });
    expect(items[2].available).toBe(false);
    expect(items[3].available).toBe(false);
  });

  it("guarda la guía al enviar y la busca junto al cliente en todo el historial", async () => {
    const p = await products.create(tenantId, { name: "Lámpara", price: 5, stock: 5 });
    const order = await buy([{ productId: p.id, quantity: 1 }], { customerName: "Zoila Única" });
    await orders.updateStatus(order.id, tenantId, "shipped", " SERVI-123 ");
    expect(emails.sendOrderStatusEmail).toHaveBeenLastCalledWith(expect.objectContaining({ trackingCode: "SERVI-123" }));
    expect((await orders.findAll(tenantId, undefined, { q: "zoila" })).map((o) => o.id)).toEqual([order.id]);
    expect((await orders.findAll(tenantId, undefined, { q: `#${order.id.slice(0, 8).toUpperCase()}` })).map((o) => o.id)).toEqual([order.id]);
    expect(await orders.findAll(randomUUID(), undefined, { q: "zoila" })).toEqual([]);
  });
});
