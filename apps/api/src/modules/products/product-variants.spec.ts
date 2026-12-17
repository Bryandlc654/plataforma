import { MAX_VARIANTS, normalizeVariants, variantsStock } from "./products.service";

const v = (value: string, extra: any = {}) => ({ options: [{ name: "Talla", value }], stock: 1, ...extra });

describe("normalizeVariants", () => {
  it("limpia los valores del formulario", () => {
    const [a] = normalizeVariants([{ options: [{ name: " Talla ", value: " M " }, { name: "Color", value: "Negro" }], price: "", stock: "4", sku: "" }]);
    expect(a).toEqual({ options: [{ name: "Talla", value: "M" }, { name: "Color", value: "Negro" }], title: "M / Negro", price: null, stock: 4, sku: null, isActive: true });
  });

  it("rechaza repetidas, opciones distintas, negativos y demasiadas", () => {
    expect(() => normalizeVariants([v("M"), v("m")])).toThrow("repetida");
    expect(() => normalizeVariants([v("M"), { options: [{ name: "Color", value: "Rojo" }] }])).toThrow("mismas opciones");
    expect(() => normalizeVariants([v("M", { stock: -1 })])).toThrow("stock");
    expect(() => normalizeVariants([v("M", { price: -1 })])).toThrow("precio");
    expect(() => normalizeVariants([{ options: [] }])).toThrow("Completa");
    expect(() => normalizeVariants(Array.from({ length: MAX_VARIANTS + 1 }, (_, i) => v(String(i))))).toThrow("hasta");
  });

  it("el stock del producto suma solo las variantes que se venden", () => {
    expect(variantsStock(normalizeVariants([v("S", { stock: 2 }), v("M", { stock: 5, isActive: false })]))).toBe(2);
  });
});
