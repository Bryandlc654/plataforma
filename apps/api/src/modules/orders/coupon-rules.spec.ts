import { BadRequestException } from "@nestjs/common";
import { assertCouponUsable, couponDiscount } from "./orders.service";

describe("reglas de cupón", () => {
  const base = { isActive: true, type: "percentage", value: "10", minAmount: null, usedCount: 0, maxUses: null };

  it("calcula porcentaje y fijo sin pasar del subtotal", () => {
    expect(couponDiscount(base, 45)).toBe(4.5);
    expect(couponDiscount({ ...base, type: "fixed", value: "100" }, 45)).toBe(45);
  });

  it("respeta el monto mínimo", () => {
    expect(() => couponDiscount({ ...base, minAmount: "50" }, 45)).toThrow(BadRequestException);
    expect(couponDiscount({ ...base, minAmount: "50" }, 60)).toBe(6);
  });

  it("rechaza cupones inactivos, vencidos, futuros o agotados", () => {
    expect(() => assertCouponUsable(null)).toThrow(/No encontramos/);
    expect(() => assertCouponUsable({ ...base, isActive: false })).toThrow(/no está disponible/);
    expect(() => assertCouponUsable({ ...base, expiresAt: new Date(Date.now() - 1000) })).toThrow(/venció/);
    expect(() => assertCouponUsable({ ...base, startsAt: new Date(Date.now() + 86400000) })).toThrow(/vigente/);
    expect(() => assertCouponUsable({ ...base, maxUses: 2, usedCount: 2 })).toThrow(/máximo de veces/);
    expect(() => assertCouponUsable(base)).not.toThrow();
  });
});
