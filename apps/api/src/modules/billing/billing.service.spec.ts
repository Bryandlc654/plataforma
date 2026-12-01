import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { BillingService } from "./billing.service";
import { PaypalClient } from "../../common/payments/paypal.client";
import { PayphoneClient, PAYPHONE_BUTTON_CONFIRM_URL, PAYPHONE_BUTTON_PREPARE_URL } from "../../common/payments/payphone.client";

const res = (ok: boolean, json: any) => ({ ok, status: ok ? 200 : 400, json: async () => json }) as any;

const plan = { id: "plan-1", slug: "pro", name: "Pro", price: "20.00", currency: "USD", isActive: true, product: "shop" };
const invoice = (over: any = {}) => ({
  id: "inv-1",
  tenantId: "t1",
  subscriptionId: "sub-1",
  amount: "20.00",
  currency: "USD",
  status: "pending",
  externalId: null,
  metadata: { provider: "payphone" },
  ...over,
});

function setup(opts: { invoice?: any; payphone?: any; paypal?: any } = {}) {
  const prisma: any = {
    plan: { findUnique: jest.fn().mockResolvedValue(plan) },
    tenant: { findUnique: jest.fn().mockResolvedValue({ id: "t1", product: "shop" }) },
    invoice: {
      findUnique: jest.fn().mockResolvedValue(opts.invoice ?? invoice()),
      create: jest.fn().mockResolvedValue(invoice()),
      update: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    subscription: {
      create: jest.fn().mockResolvedValue({ id: "sub-1" }),
      findUnique: jest.fn().mockResolvedValue({ id: "sub-1", planId: "plan-1" }),
      updateMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
  };
  prisma.$transaction = jest.fn((fn: any) => (typeof fn === "function" ? fn(prisma) : Promise.all(fn)));
  const config: any = { get: (k: string) => (k === "FRONTEND_URL" ? "https://app.test/" : undefined) };
  const subscriptions: any = { activatePaidSubscription: jest.fn().mockResolvedValue({}) };
  const platform: any = {
    getPayphoneCredentials: jest.fn().mockResolvedValue(opts.payphone ?? { enabled: true, token: "PTOKEN", storeId: "S1", source: "db" }),
    getPaypalCredentials: jest.fn().mockResolvedValue(opts.paypal ?? { enabled: true, mode: "sandbox", clientId: "id", secret: "sec" }),
  };
  const paypal = new PaypalClient();
  jest.spyOn(paypal, "accessToken").mockResolvedValue("token");
  const service = new BillingService(prisma, config, subscriptions, platform, paypal, new PayphoneClient());
  return { service, prisma, subscriptions };
}

describe("BillingService Payphone (planes)", () => {
  let fetchMock: jest.Mock;
  beforeEach(() => {
    fetchMock = jest.fn();
    (global as any).fetch = fetchMock;
  });

  it("prepara el cobro en el dominio correcto de Payphone y sin query en responseUrl", async () => {
    const { service, prisma } = setup();
    fetchMock.mockResolvedValueOnce(res(true, { paymentId: 123, payWithCard: "https://pay.payphonetodoesposible.com/pay/abc" }));
    const out = await service.generatePaymentLink("t1", "pro");

    expect(fetchMock.mock.calls[0][0]).toBe(PAYPHONE_BUTTON_PREPARE_URL);
    expect(PAYPHONE_BUTTON_PREPARE_URL).toBe("https://pay.payphonetodoesposible.com/api/button/Prepare");
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer PTOKEN");
    expect(body).toMatchObject({ amount: 2000, clientTransactionId: "inv-1", storeId: "S1", responseUrl: "https://app.test/dashboard/billing/success" });
    expect(out.paymentUrl).toContain("payphonetodoesposible.com");
    expect(prisma.invoice.update).toHaveBeenCalledWith(expect.objectContaining({ data: { metadata: expect.objectContaining({ payphonePaymentId: "123" }) } }));
    // Los intentos anteriores sin pagar quedan vencidos.
    expect(prisma.invoice.updateMany).toHaveBeenCalledWith({ where: { tenantId: "t1", status: "pending" }, data: { status: "expired" } });
  });

  it("no simula el pago si Payphone no está configurado", async () => {
    const { service } = setup({ payphone: { enabled: false, token: "", storeId: "", source: "none" } });
    await expect(service.generatePaymentLink("t1", "pro")).rejects.toThrow(/no está configurada/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("confirma con Payphone y activa el plan", async () => {
    const { service, prisma, subscriptions } = setup();
    fetchMock.mockResolvedValueOnce(res(true, { statusCode: 3, transactionStatus: "Approved", clientTransactionId: "inv-1", amount: 2000, transactionId: 555, authorizationCode: "AUT" }));
    const out: any = await service.confirmPayphonePlanPayment("t1", 555, "inv-1");

    expect(fetchMock.mock.calls[0][0]).toBe(PAYPHONE_BUTTON_CONFIRM_URL);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ id: 555, clientTxId: "inv-1" });
    expect(prisma.invoice.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "inv-1", status: { not: "paid" } }, data: expect.objectContaining({ status: "paid", externalId: "555" }) }));
    expect(subscriptions.activatePaidSubscription).toHaveBeenCalledWith("t1", "plan-1", expect.objectContaining({ paymentMethod: "payphone", invoiceId: "inv-1" }));
    expect(out.action).toBe("activated");
  });

  it("no activa si el monto confirmado no coincide", async () => {
    const { service, subscriptions } = setup();
    fetchMock.mockResolvedValueOnce(res(true, { statusCode: 3, transactionStatus: "Approved", clientTransactionId: "inv-1", amount: 100 }));
    await expect(service.confirmPayphonePlanPayment("t1", 555, "inv-1")).rejects.toBeInstanceOf(BadRequestException);
    expect(subscriptions.activatePaidSubscription).not.toHaveBeenCalled();
  });

  it("no activa una transacción cancelada", async () => {
    const { service, subscriptions } = setup();
    fetchMock.mockResolvedValueOnce(res(true, { statusCode: 2, transactionStatus: "Canceled", clientTransactionId: "inv-1", amount: 2000 }));
    await expect(service.confirmPayphonePlanPayment("t1", 555, "inv-1")).rejects.toThrow(/no fue aprobado/);
    expect(subscriptions.activatePaidSubscription).not.toHaveBeenCalled();
  });

  it("no deja confirmar la factura de otro tenant", async () => {
    const { service } = setup({ invoice: invoice({ tenantId: "otro" }) });
    await expect(service.confirmPayphonePlanPayment("t1", 555, "inv-1")).rejects.toBeInstanceOf(ForbiddenException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("es idempotente si la factura ya está pagada", async () => {
    const { service, subscriptions } = setup({ invoice: invoice({ status: "paid" }) });
    const out: any = await service.confirmPayphonePlanPayment("t1", 555, "inv-1");
    expect(out.action).toBe("already_processed");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(subscriptions.activatePaidSubscription).not.toHaveBeenCalled();
  });
});

describe("BillingService PayPal (planes)", () => {
  let fetchMock: jest.Mock;
  beforeEach(() => {
    fetchMock = jest.fn();
    (global as any).fetch = fetchMock;
  });

  const capture = (value: string, currency = "USD") => ({
    id: "ORD-1",
    status: "COMPLETED",
    purchase_units: [{ reference_id: "inv-1", payments: { captures: [{ id: "CAP-1", status: "COMPLETED", amount: { value, currency_code: currency } }] } }],
  });

  it("reembolsa y no activa si el monto capturado no coincide", async () => {
    const { service, subscriptions } = setup({ invoice: invoice({ externalId: "ORD-1", metadata: { provider: "paypal", paypalOrderId: "ORD-1" } }) });
    fetchMock.mockResolvedValueOnce(res(true, capture("1.00"))).mockResolvedValueOnce(res(true, {}));
    await expect(service.capturePaypalPlanOrder("t1", "inv-1", "ORD-1")).rejects.toThrow(/reembolsado/);
    expect(String(fetchMock.mock.calls[1][0])).toContain("/v2/payments/captures/CAP-1/refund");
    expect(subscriptions.activatePaidSubscription).not.toHaveBeenCalled();
  });

  it("rechaza una orden de PayPal que no es la de la factura", async () => {
    const { service } = setup({ invoice: invoice({ externalId: "ORD-1", metadata: { provider: "paypal", paypalOrderId: "ORD-1" } }) });
    await expect(service.capturePaypalPlanOrder("t1", "inv-1", "ORD-BARATA")).rejects.toBeInstanceOf(BadRequestException);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("activa el plan cuando monto y moneda coinciden", async () => {
    const { service, subscriptions } = setup({ invoice: invoice({ externalId: "ORD-1", metadata: { provider: "paypal", paypalOrderId: "ORD-1" } }) });
    fetchMock.mockResolvedValueOnce(res(true, capture("20.00")));
    const out: any = await service.capturePaypalPlanOrder("t1", "inv-1", "ORD-1");
    expect(out.action).toBe("activated");
    expect(subscriptions.activatePaidSubscription).toHaveBeenCalledWith("t1", "plan-1", expect.objectContaining({ paymentMethod: "paypal" }));
  });
});
