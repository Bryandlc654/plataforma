import { shopTransitionError } from "./orders.service";

describe("shopTransitionError", () => {
  it("permite el flujo normal de un pedido", () => {
    expect(shopTransitionError("pending", "paid")).toBeNull();
    expect(shopTransitionError("paid", "shipped")).toBeNull();
    expect(shopTransitionError("shipped", "delivered")).toBeNull();
    expect(shopTransitionError("pending", "shipped")).toBeNull(); // contra entrega: sale antes de cobrarse
    expect(shopTransitionError("pending", "cancelled")).toBeNull();
  });

  it("rechaza estados inventados", () => {
    expect(shopTransitionError("pending", "hacked")).toBe("Estado de pedido inválido");
    expect(shopTransitionError("pending", "")).toBe("Estado de pedido inválido");
  });

  it("no deja revivir un pedido cancelado ni cambiar uno entregado", () => {
    expect(shopTransitionError("cancelled", "paid")).toMatch(/cancelado/);
    expect(shopTransitionError("delivered", "cancelled")).toMatch(/entregado/);
  });

  it("no deja retroceder un pedido enviado a pagado", () => {
    expect(shopTransitionError("shipped", "paid")).toMatch(/no es posible/);
  });

  it("repetir el mismo estado no es un error", () => {
    expect(shopTransitionError("paid", "paid")).toBeNull();
  });
});
