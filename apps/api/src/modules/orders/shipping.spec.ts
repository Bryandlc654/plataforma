import { BadRequestException } from "@nestjs/common";
import { parseShippingInput, readShippingSettings, storeCurrency } from "./shipping";

describe("parseShippingInput", () => {
  it("exige al menos una forma de entrega", () => {
    expect(() => parseShippingInput({ delivery: { enabled: false }, pickup: { enabled: false } })).toThrow(BadRequestException);
  });

  it("exige la dirección de retiro si el retiro está activo", () => {
    expect(() => parseShippingInput({ delivery: { enabled: false }, pickup: { enabled: true, address: "  " } })).toThrow(BadRequestException);
  });

  it("exige nombre en cada zona y limpia montos inválidos", () => {
    expect(() => parseShippingInput({ delivery: { enabled: true, zones: [{ name: "" }] } })).toThrow(BadRequestException);
    const out = parseShippingInput({ delivery: { enabled: true, fee: -5, freeFrom: "abc", zones: [{ id: "a b", name: "Norte", fee: "2.555" }] } });
    expect(out.delivery.fee).toBe(0);
    expect(out.delivery.freeFrom).toBeNull();
    expect(out.delivery.zones).toEqual([{ id: "ab", name: "Norte", fee: 2.56 }]);
  });

  it("no repite ids de zona", () => {
    const out = parseShippingInput({ delivery: { enabled: true, zones: [{ id: "z", name: "A" }, { id: "z", name: "B" }] } });
    expect(new Set(out.delivery.zones.map((z) => z.id)).size).toBe(2);
  });
});

describe("readShippingSettings / storeCurrency", () => {
  it("sin configuración: envío a domicilio sin costo, sin retiro, en USD", () => {
    expect(readShippingSettings({})).toEqual({
      delivery: { enabled: true, fee: 0, freeFrom: null, zones: [] },
      pickup: { enabled: false, address: "", instructions: "" },
    });
    expect(storeCurrency({})).toBe("USD");
    expect(storeCurrency({ currency: "xyz" })).toBe("USD");
    expect(storeCurrency({ currency: "cop" })).toBe("COP");
  });
});
