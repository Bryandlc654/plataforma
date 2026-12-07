import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

const PRODUCT_FIELDS = [
  "name", "slug", "description", "price", "comparePrice", "currency",
  "sku", "stock", "isActive", "isFeatured", "images", "variants", "categoryId",
] as const;

const money = (v: unknown) => Math.round(Number(v) * 100) / 100;

/**
 * Normaliza los números del formulario de producto: un campo vacío del panel llega como "" y la
 * base lo rechazaba (error 500). El precio anterior vacío significa "sin oferta" (null).
 */
export function normalizeProductNumbers(data: any, current?: { price: number }) {
  const out = { ...data };
  if (out.price !== undefined) {
    const n = Number(out.price);
    if (out.price === "" || out.price === null || !Number.isFinite(n) || n < 0) throw new BadRequestException("Escribe un precio válido (0 o más)");
    out.price = money(n);
  }
  if (out.comparePrice !== undefined) {
    if (out.comparePrice === "" || out.comparePrice === null || Number(out.comparePrice) === 0) out.comparePrice = null;
    else {
      const n = Number(out.comparePrice);
      if (!Number.isFinite(n) || n < 0) throw new BadRequestException("El precio antes de la oferta no es válido");
      out.comparePrice = money(n);
      const price = out.price ?? current?.price;
      if (price !== undefined && out.comparePrice <= Number(price)) {
        throw new BadRequestException("El precio antes de la oferta debe ser mayor que el precio actual");
      }
    }
  }
  if (out.stock !== undefined) {
    const n = Number(out.stock === "" ? 0 : out.stock);
    if (!Number.isInteger(n) || n < 0) throw new BadRequestException("El stock debe ser un número entero (0 o más)");
    out.stock = n;
  }
  if (out.categoryId === "") out.categoryId = null;
  return out;
}

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  private pick(data: any, fields: readonly string[]) {
    const out: any = {};
    for (const key of fields) {
      if (data && data[key] !== undefined) out[key] = data[key];
    }
    return out;
  }

  private slugify(value: string): string {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  /** La categoría tiene que ser de este negocio. */
  private async assertCategory(tenantId: string, categoryId: unknown) {
    if (!categoryId) return;
    const c = await this.prisma.productCategory.findFirst({ where: { id: String(categoryId), tenantId }, select: { id: true } });
    if (!c) throw new BadRequestException("Esa categoría no existe");
  }

  private async save<T>(op: () => Promise<T>): Promise<T> {
    try {
      return await op();
    } catch (err: any) {
      if (err?.code === "P2002") throw new BadRequestException("Ya tienes un producto con ese enlace. Cambia el enlace o el nombre.");
      throw err;
    }
  }

  async create(tenantId: string, dto: any) {
    const data = normalizeProductNumbers(this.pick(dto, PRODUCT_FIELDS));
    if (!String(data.name || "").trim()) throw new BadRequestException("El nombre es obligatorio");
    data.name = String(data.name).trim();
    if (data.price === undefined) throw new BadRequestException("Escribe un precio válido (0 o más)");
    if (!data.slug) data.slug = this.slugify(data.name) || `producto-${Date.now()}`;
    await this.assertCategory(tenantId, data.categoryId);
    return this.save(() => this.prisma.product.create({ data: { ...data, tenantId } }));
  }

  async findAll(tenantId: string, categoryId?: string) {
    const where: any = { tenantId };
    if (categoryId) where.categoryId = categoryId;
    return this.prisma.product.findMany({ where, include: { category: true }, orderBy: { createdAt: "desc" }, take: 200 });
  }

  async findById(id: string, tenantId: string) {
    const p = await this.prisma.product.findFirst({ where: { id, tenantId }, include: { category: true } });
    if (!p) throw new NotFoundException("Product not found");
    return p;
  }

  private async assertExists(id: string, tenantId: string) {
    const p = await this.prisma.product.findFirst({ where: { id, tenantId }, select: { id: true } });
    if (!p) throw new NotFoundException("Product not found");
  }

  async update(id: string, tenantId: string, data: any) {
    const current = await this.prisma.product.findFirst({ where: { id, tenantId }, select: { price: true } });
    if (!current) throw new NotFoundException("Product not found");
    const clean = normalizeProductNumbers(this.pick(data, PRODUCT_FIELDS), { price: Number(current.price) });
    if (clean.name !== undefined) {
      clean.name = String(clean.name || "").trim();
      if (!clean.name) throw new BadRequestException("El nombre es obligatorio");
    }
    await this.assertCategory(tenantId, clean.categoryId);
    return this.save(() => this.prisma.product.update({ where: { id }, data: clean }));
  }

  async remove(id: string, tenantId: string) {
    await this.assertExists(id, tenantId);
    // Borrarlo arrastraría sus líneas de los pedidos ya hechos (cascada) y el historial quedaría
    // con totales sin productos. Si ya se vendió, se archiva (deja de mostrarse en la tienda).
    const sold = await this.prisma.orderItem.count({ where: { productId: id } });
    if (sold > 0) {
      await this.prisma.product.update({ where: { id }, data: { isActive: false } });
      return {
        deleted: false,
        archived: true,
        message: "Este producto ya tiene pedidos, así que lo desactivamos en lugar de borrarlo: ya no se muestra en tu tienda y tus pedidos conservan su detalle.",
      };
    }
    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (err: any) {
      // La base impide borrar un producto con pedidos (RESTRICT): si se vendió justo ahora, se archiva.
      if (err?.code !== "P2003") throw err;
      await this.prisma.product.update({ where: { id }, data: { isActive: false } });
      return { deleted: false, archived: true, message: "Este producto ya tiene pedidos, así que lo desactivamos en lugar de borrarlo: ya no se muestra en tu tienda y tus pedidos conservan su detalle." };
    }
    return { deleted: true };
  }

  async getCategories(tenantId: string) {
    return this.prisma.productCategory.findMany({ where: { tenantId }, orderBy: { sortOrder: "asc" } });
  }

  async createCategory(tenantId: string, dto: { name: string; slug?: string }) {
    const name = String(dto?.name || "").trim();
    if (!name) throw new BadRequestException("El nombre es obligatorio");
    const slug = dto.slug ? this.slugify(dto.slug) : this.slugify(name);
    return this.prisma.productCategory.create({ data: { tenantId, name, slug } });
  }
}
