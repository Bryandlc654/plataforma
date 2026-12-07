import { normalizeCouponInput } from "./coupons.service";

describe("normalizeCouponInput", () => {
  it("normaliza un cupón válido", () => {
    const out = normalizeCouponInput({ code: " verano10 ", type: "percentage", value: "10", maxUses: "", minAmount: "20" });
    expect(out).toMatchObject({ code: "VERANO10", type: "percentage", value: 10, maxUses: null, minAmount: 20 });
  });

  it("rechaza valores imposibles", () => {
    expect(() => normalizeCouponInput({ code: "MAL", type: "percentage", value: 150 })).toThrow(/100%/);
    expect(() => normalizeCouponInput({ code: "NEG", type: "fixed", value: -5 })).toThrow(/mayor que 0/);
    expect(() => normalizeCouponInput({ code: "CERO", type: "percentage", value: "" })).toThrow(/mayor que 0/);
    expect(() => normalizeCouponInput({ code: "RARO", type: "x", value: 5 })).toThrow(/porcentaje o un monto fijo/);
    expect(() => normalizeCouponInput({ code: "USOS", value: 5, maxUses: 0 })).toThrow(/entero desde 1/);
  });

  it("valida el código", () => {
    expect(() => normalizeCouponInput({ code: "", value: 5 })).toThrow(/Escribe un código/);
    expect(() => normalizeCouponInput({ code: "con espacio", value: 5 })).toThrow(/sin espacios/);
  });

  it("valida las fechas", () => {
    expect(() => normalizeCouponInput({ code: "FECHA", value: 5, startsAt: "2026-12-10", expiresAt: "2026-12-01" })).toThrow(/posterior/);
  });

  it("en edición solo revisa lo que llega", () => {
    expect(normalizeCouponInput({ isActive: false }, { partial: true, currentType: "percentage", currentValue: 10 })).toEqual({ isActive: false });
    // Cambiar a porcentaje un cupón fijo de 50 lo dejaría en 50%: válido. De 150, no.
    expect(() => normalizeCouponInput({ type: "percentage" }, { partial: true, currentType: "fixed", currentValue: 150 })).toThrow(/100%/);
  });
});
