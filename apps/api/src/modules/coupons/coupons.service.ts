import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

const COUPON_FIELDS = [
  "code", "type", "value", "minAmount", "maxUses", "startsAt", "expiresAt", "isActive",
] as const;

/**
 * Valida y normaliza los datos de un cupón. Con partial (edición) solo revisa lo que llega;
 * el tipo actual se pasa para validar el valor contra él.
 */
export function normalizeCouponInput(raw: any, opts: { partial?: boolean; currentType?: string; currentValue?: number } = {}): any {
  const out: any = {};
  for (const key of COUPON_FIELDS) {
    if (raw && raw[key] !== undefined) out[key] = raw[key];
  }
  const has = (k: string) => out[k] !== undefined;

  if (!opts.partial || has("code")) {
    const code = String(out.code ?? "").trim().toUpperCase();
    if (!code) throw new BadRequestException("Escribe un código para el cupón");
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new BadRequestException("El código debe tener de 3 a 30 letras o números, sin espacios");
    out.code = code;
  }
  if (!opts.partial || has("type")) {
    const type = String(out.type ?? "percentage");
    if (type !== "percentage" && type !== "fixed") throw new BadRequestException("Elige si el descuento es un porcentaje o un monto fijo");
    out.type = type;
  }
  const type = out.type ?? opts.currentType ?? "percentage";
  if (!opts.partial || has("value") || has("type")) {
    const value = has("value") ? Number(out.value) : Number(opts.currentValue);
    if (!Number.isFinite(value) || value <= 0) throw new BadRequestException("El valor del descuento debe ser mayor que 0");
    if (type === "percentage" && value > 100) throw new BadRequestException("Un descuento en porcentaje no puede pasar de 100%");
    out.value = Math.round(value * 100) / 100;
  }
  if (has("minAmount")) {
    if (out.minAmount === null || out.minAmount === "") out.minAmount = null;
    else {
      const min = Number(out.minAmount);
      if (!Number.isFinite(min) || min < 0) throw new BadRequestException("La compra mínima no puede ser negativa");
      out.minAmount = min || null;
    }
  }
  if (has("maxUses")) {
    if (out.maxUses === null || out.maxUses === "") out.maxUses = null;
    else {
      const max = Number(out.maxUses);
      if (!Number.isInteger(max) || max < 1) throw new BadRequestException("Los usos máximos deben ser un número entero desde 1 (o déjalo vacío para ilimitado)");
      out.maxUses = max;
    }
  }
  for (const k of ["startsAt", "expiresAt"]) {
    if (!has(k)) continue;
    if (out[k] === null || out[k] === "") { out[k] = null; continue; }
    const d = new Date(out[k]);
    if (Number.isNaN(d.getTime())) throw new BadRequestException("Fecha inválida");
    out[k] = d;
  }
  if (out.startsAt && out.expiresAt && out.expiresAt <= out.startsAt) {
    throw new BadRequestException("La fecha de vencimiento debe ser posterior a la de inicio");
  }
  if (has("isActive")) out.isActive = !!out.isActive;
  return out;
}

function isDuplicate(err: any) {
  return err?.code === "P2002";
}

@Injectable()
export class CouponsService {
  constructor(private prisma: PrismaService) {}

  async create(tenantId: string, dto: any) {
    const data = normalizeCouponInput(dto);
    try {
      return await this.prisma.coupon.create({ data: { ...data, tenantId } });
    } catch (err) {
      if (isDuplicate(err)) throw new BadRequestException(`Ya tienes un cupón con el código ${data.code}`);
      throw err;
    }
  }

  async findAll(tenantId: string) {
    return this.prisma.coupon.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } });
  }

  async validate(tenantId: string, code: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { tenantId_code: { tenantId, code } } });
    if (!coupon) throw new NotFoundException("Cupón no encontrado");
    if (!coupon.isActive) throw new BadRequestException("Cupón inactivo");
    if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new BadRequestException("Cupón expirado");
    if (coupon.startsAt && coupon.startsAt > new Date()) throw new BadRequestException("Cupón aún no válido");
    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) throw new BadRequestException("Cupón agotado");
    return coupon;
  }

  private async assertOwned(id: string, tenantId: string) {
    const existing = await this.prisma.coupon.findFirst({ where: { id, tenantId }, select: { id: true, type: true, value: true } });
    if (!existing) throw new NotFoundException("Cupón no encontrado");
    return existing;
  }

  async update(id: string, tenantId: string, data: any) {
    const existing = await this.assertOwned(id, tenantId);
    const clean = normalizeCouponInput(data, { partial: true, currentType: existing.type, currentValue: Number(existing.value) });
    try {
      return await this.prisma.coupon.update({ where: { id }, data: clean });
    } catch (err) {
      if (isDuplicate(err)) throw new BadRequestException(`Ya tienes un cupón con el código ${clean.code}`);
      throw err;
    }
  }

  async remove(id: string, tenantId: string) {
    await this.assertOwned(id, tenantId);
    await this.prisma.coupon.delete({ where: { id } });
    return { deleted: true };
  }
}
