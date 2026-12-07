import { BadRequestException } from "@nestjs/common";
import { PaymentsService } from "./payments.service";
import { PaypalClient } from "../../common/payments/paypal.client";
import { PayphoneClient } from "../../common/payments/payphone.client";

/** Respuesta mínima de fetch. */
const res = (ok: boolean, json: any) => ({ ok, status: ok ? 200 : 400, json: async () => json }) as any;

const paypal = { enabled: true, mode: "sandbox", clientId: "id", secret: "s" };
const payphone = { enabled: true, mode: "sandbox", token: "t", storeId: "st" };

function setup(order: any) {
  const prisma: any = {
    order: {
      findFirst: jest.fn().mockResolvedValue(order),
      update: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const ordersService: any = { reReserveStock: jest.fn().mockResolvedValue(true), releaseOrder: jest.fn().mockResolvedValue(true), notifyOrder: jest.fn().mockResolvedValue(undefined) };
  const paypalClient = new PaypalClient();
  jest.spyOn(paypalClient, "accessToken").mockResolvedValue("token");
  const service = new PaymentsService(prisma, ordersService, paypalClient, new PayphoneClient());
  const s = service as any;
  s.loadPaymentGateway = jest.fn().mockResolvedValue({ providers: { paypal, payphone } });
  return { service, prisma, ordersService };
}

const capture = (value: string, opts: { reference?: string; currency?: string; status?: string } = {}) => ({
  id: "PP-1",
  status: "COMPLETED",
  purchase_units: [{
    reference_id: opts.reference ?? "order-1",
    payments: { captures: [{ id: "CAP-1", status: opts.status ?? "COMPLETED", amount: { value, currency_code: opts.currency ?? "USD" } }] },
  }],
});

describe("PaymentsService.capturePaypalOrder", () => {
  const paypalOrder = { id: "order-1", tenantId: "t1", status: "pending", paymentMethod: "paypal", paymentReference: "PP-1", totalAmount: "500.00", currency: "USD" };
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    (global as any).fetch = fetchMock;
  });

  it("rechaza capturar contra un pedido contra entrega (sin referencia de PayPal)", async () => {
    const { service, prisma } = setup({ ...paypalOrder, paymentMethod: "cod", paymentReference: null });
    await expect(service.capturePaypalOrder("t1", "PP-BARATO", "order-1")).rejects.toBeInstanceOf(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(prisma.order.update).not.toHaveBeenCalled();
  });

  it("rechaza una orden de PayPal distinta a la del pedido", async () => {
    const { service, prisma } = setup(paypalOrder);
    await expect(service.capturePaypalOrder("t1", "PP-OTRA", "order-1")).rejects.toBeInstanceOf(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(prisma.order.update).not.toHaveBeenCalled();
  });

  it("reembolsa y no marca pagado si el monto capturado no coincide", async () => {
    const { service, prisma } = setup(paypalOrder);
    fetchMock.mockResolvedValueOnce(res(true, capture("1.00"))).mockResolvedValueOnce(res(true, {}));
    await expect(service.capturePaypalOrder("t1", "PP-1", "order-1")).rejects.toBeInstanceOf(BadRequestException);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1][0])).toContain("/v2/payments/captures/CAP-1/refund");
    expect(prisma.order.update).not.toHaveBeenCalled();
    expect(prisma.order.updateMany).not.toHaveBeenCalled();
  });

  it("reembolsa si la moneda o la referencia no coinciden", async () => {
    for (const bad of [capture("500.00", { currency: "EUR" }), capture("500.00", { reference: "otro-pedido" })]) {
      const { service, prisma } = setup(paypalOrder);
      fetchMock.mockReset();
      fetchMock.mockResolvedValueOnce(res(true, bad)).mockResolvedValueOnce(res(true, {}));
      await expect(service.capturePaypalOrder("t1", "PP-1", "order-1")).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.order.update).not.toHaveBeenCalled();
    }
  });

  it("marca pagado cuando referencia, monto y moneda coinciden", async () => {
    const { service, prisma, ordersService } = setup(paypalOrder);
    fetchMock.mockResolvedValueOnce(res(true, capture("500.00")));
    const out = await service.capturePaypalOrder("t1", "PP-1", "order-1");
    expect(out.status).toBe("paid");
    expect(prisma.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "order-1", status: "pending" }, data: expect.objectContaining({ status: "paid", paymentReference: "CAP-1" }) })
    );
    // La venta en línea se avisa al comprador y al vendedor recién cuando se cobra.
    expect(ordersService.notifyOrder).toHaveBeenCalledWith("order-1");
  });

  it("es idempotente si el pedido ya estaba pagado", async () => {
    const { service, prisma, ordersService } = setup({ ...paypalOrder, status: "paid" });
    const out: any = await service.capturePaypalOrder("t1", "PP-1", "order-1");
    expect(out.alreadyPaid).toBe(true);
    expect(ordersService.notifyOrder).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(prisma.order.update).not.toHaveBeenCalled();
  });
});

describe("PaymentsService.confirmPayphone", () => {
  const order = { id: "order-2", tenantId: "t1", status: "pending", paymentMethod: "payphone", paymentReference: "order-2", totalAmount: "20.00" };

  beforeEach(() => { (global as any).fetch = jest.fn(); });

  it("rechaza una transacción aprobada que pertenece a otro pedido", async () => {
    const { service, prisma } = setup(order);
    (global as any).fetch.mockResolvedValueOnce(res(true, { statusCode: 3, transactionStatus: "Approved", amount: 2000, clientTransactionId: "otro" }));
    await expect(service.confirmPayphone("t1", 99, "order-2")).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.order.updateMany).not.toHaveBeenCalled();
  });

  it("rechaza si el monto no coincide", async () => {
    const { service, prisma } = setup(order);
    (global as any).fetch.mockResolvedValueOnce(res(true, { statusCode: 3, transactionStatus: "Approved", amount: 100, clientTransactionId: "order-2" }));
    await expect(service.confirmPayphone("t1", 99, "order-2")).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.order.updateMany).not.toHaveBeenCalled();
  });

  it("marca pagado cuando la transacción y el monto coinciden", async () => {
    const { service, prisma } = setup(order);
    (global as any).fetch.mockResolvedValueOnce(res(true, { statusCode: 3, transactionStatus: "Approved", amount: 2000, clientTransactionId: "order-2", transactionId: 99 }));
    const out: any = await service.confirmPayphone("t1", 99, "order-2");
    expect(out.status).toBe("paid");
    expect(prisma.order.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "order-2", status: "pending" } }));
  });

  it("si el pedido venció mientras se pagaba, vuelve a reservar stock y lo marca pagado", async () => {
    const { service, prisma, ordersService } = setup(order);
    prisma.order.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
    (global as any).fetch.mockResolvedValueOnce(res(true, { statusCode: 3, transactionStatus: "Approved", amount: 2000, clientTransactionId: "order-2", transactionId: 99 }));
    await service.confirmPayphone("t1", 99, "order-2");
    expect(ordersService.reReserveStock).toHaveBeenCalledWith("order-2");
    expect(prisma.order.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { id: "order-2", status: "cancelled" }, data: expect.objectContaining({ status: "paid" }) }));
  });
});

describe("PaymentsService.capturePaypalOrder con pedido vencido", () => {
  it("no captura un pedido cancelado por vencimiento", async () => {
    const fetchMock = jest.fn();
    (global as any).fetch = fetchMock;
    const { service, prisma } = setup({ id: "order-1", tenantId: "t1", status: "cancelled", paymentMethod: "paypal", paymentReference: "PP-1", totalAmount: "5.00", currency: "USD" });
    await expect(service.capturePaypalOrder("t1", "PP-1", "order-1")).rejects.toBeInstanceOf(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(prisma.order.update).not.toHaveBeenCalled();
  });
});

describe("PaymentsService.capturePaypalOrder con barrido en paralelo", () => {
  it("si el pedido se canceló mientras se capturaba, lo recupera (el dinero ya se cobró)", async () => {
    const fetchMock = jest.fn().mockResolvedValueOnce(res(true, capture("500.00")));
    (global as any).fetch = fetchMock;
    const { service, prisma, ordersService } = setup({ id: "order-1", tenantId: "t1", status: "pending", paymentMethod: "paypal", paymentReference: "PP-1", totalAmount: "500.00", currency: "USD", notes: null });
    prisma.order.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
    await service.capturePaypalOrder("t1", "PP-1", "order-1");
    expect(ordersService.reReserveStock).toHaveBeenCalledWith("order-1");
    expect(prisma.order.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: { id: "order-1", status: "cancelled" } }));
  });
});

describe("PaymentsService.updateConfig", () => {
  it("cifra el secret y el token, y exige credenciales para activar", async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
    const prisma: any = {
      userTenant: { findUnique: jest.fn().mockResolvedValue({ isOwner: true }) },
      tenant: { findUnique: jest.fn().mockResolvedValue({ settings: { other: 1 } }), update: jest.fn().mockResolvedValue({}) },
    };
    const service = new PaymentsService(prisma, {} as any, new PaypalClient(), new PayphoneClient());

    await expect(service.updateConfig("t1", "u1", { providers: { paypal: { enabled: true, clientId: "id" } } })).rejects.toBeInstanceOf(BadRequestException);

    const out: any = await service.updateConfig("t1", "u1", {
      defaultMethod: "payphone",
      providers: { paypal: { enabled: true, clientId: "id", secret: "SECRETO" }, payphone: { enabled: true, token: "TOKEN", storeId: "st" } },
    });
    const saved = prisma.tenant.update.mock.calls[0][0].data.settings;
    expect(saved.other).toBe(1);
    expect(saved.paymentGateway.providers.paypal.secret).toMatch(/^enc:v1:/);
    expect(saved.paymentGateway.providers.payphone.token).toMatch(/^enc:v1:/);
    expect(JSON.stringify(saved)).not.toContain("SECRETO");
    expect(out.providers.paypal).not.toHaveProperty("secret");
    expect(out.providers.paypal.hasSecret).toBe(true);
  });

  it("solo el owner puede cambiar las credenciales", async () => {
    const prisma: any = { userTenant: { findUnique: jest.fn().mockResolvedValue({ isOwner: false }) } };
    const service = new PaymentsService(prisma, {} as any, new PaypalClient(), new PayphoneClient());
    await expect(service.updateConfig("t1", "u2", {})).rejects.toThrow(/owner/);
  });
});
