import { checkoutPaymentOptions } from "./checkout-payment-options";

const paypal = { enabled: true, mode: "sandbox", clientId: "cid", secret: "sec" };

describe("checkoutPaymentOptions", () => {
  it("contra entrega está activo por defecto", () => {
    const o = checkoutPaymentOptions({});
    expect(o.codOn).toBe(true);
    expect(o.defaultMethod).toBe("cod");
  });

  it("se puede apagar contra entrega si hay pago en línea", () => {
    const o = checkoutPaymentOptions({ paymentGateway: { defaultMethod: "cod", cod: { enabled: false }, providers: { paypal } } });
    expect(o.codOn).toBe(false);
    expect(o.paypalOn).toBe(true);
    expect(o.defaultMethod).toBe("paypal");
  });

  it("si ninguna pasarela puede cobrar (moneda no soportada), contra entrega se ofrece igual", () => {
    const o = checkoutPaymentOptions({ currency: "COP", paymentGateway: { cod: { enabled: false }, providers: { paypal } } });
    expect(o.paypalOn).toBe(false);
    expect(o.codOn).toBe(true);
    expect(o.defaultMethod).toBe("cod");
  });
});
