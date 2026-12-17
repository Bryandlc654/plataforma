import { hasPaidPlan, siteIndexable } from "./seo-helpers";

const free = { slug: "free", price: 0 };
const pro = { slug: "pro", price: "29.99" };

describe("siteIndexable", () => {
  it("en prueba no se indexa en klibix.com", () => {
    expect(siteIndexable({ subdomain: "demo" }, { plan: free, subscriptions: [] })).toBe(false);
    expect(siteIndexable({ subdomain: "demo" }, { plan: null })).toBe(false);
  });

  it("se indexa cuando paga, por plan asignado o suscripción activa", () => {
    expect(siteIndexable({ subdomain: "demo" }, { plan: pro })).toBe(true);
    expect(siteIndexable({ subdomain: "demo" }, { plan: free, subscriptions: [{ plan: pro }] })).toBe(true);
  });

  it("una suscripción al plan gratuito no cuenta como pago", () => {
    expect(hasPaidPlan({ plan: free, subscriptions: [{ plan: free }] })).toBe(false);
  });

  it("con dominio propio se indexa siempre", () => {
    expect(siteIndexable({ domain: "cliente.com" }, { plan: free })).toBe(true);
  });
});
