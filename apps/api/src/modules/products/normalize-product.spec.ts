import { normalizeProductNumbers } from "./products.service";

describe("normalizeProductNumbers", () => {
  it("vaciar el precio anterior quita la oferta", () => {
    expect(normalizeProductNumbers({ comparePrice: "" }).comparePrice).toBeNull();
    expect(normalizeProductNumbers({ comparePrice: null }).comparePrice).toBeNull();
  });

  it("convierte los textos del formulario en números", () => {
    expect(normalizeProductNumbers({ price: "39.9", comparePrice: "45", stock: "6" })).toMatchObject({ price: 39.9, comparePrice: 45, stock: 6 });
    expect(normalizeProductNumbers({ stock: "" }).stock).toBe(0);
  });

  it("rechaza valores imposibles", () => {
    expect(() => normalizeProductNumbers({ price: "-1" })).toThrow(/precio válido/);
    expect(() => normalizeProductNumbers({ price: "" })).toThrow(/precio válido/);
    expect(() => normalizeProductNumbers({ stock: "2.5" })).toThrow(/entero/);
  });

  it("el precio anterior tiene que ser mayor que el actual", () => {
    expect(() => normalizeProductNumbers({ price: 50, comparePrice: 45 })).toThrow(/mayor/);
    expect(() => normalizeProductNumbers({ comparePrice: 40 }, { price: 45 })).toThrow(/mayor/);
  });
});
