import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

const PRODUCT_FIELDS = [
  "name", "slug", "description", "price", "comparePrice", "currency",
  "sku", "stock", "isActive", "isFeatured", "images", "variants", "categoryId", "seoTitle", "seoDesc",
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

export const MAX_VARIANTS = 100;
export const MAX_OPTIONS = 3;

export interface VariantInput {
  id?: string;
  options: Array<{ name: string; value: string }>;
  title: string;
  price: number | null;
  stock: number;
  sku: string | null;
  isActive: boolean;
}

const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

/** Valida las variantes que manda el panel (talla, color...). Una lista vacía quita las variantes. */
export function normalizeVariants(raw: unknown): VariantInput[] {
  if (!Array.isArray(raw)) throw new BadRequestException("Las variantes no son válidas");
  if (raw.length > MAX_VARIANTS) throw new BadRequestException(`Un producto puede tener hasta ${MAX_VARIANTS} variantes`);
  const seen = new Set<string>();
  let names = "";
  return raw.map((v: any) => {
    const options = (Array.isArray(v?.options) ? v.options : []).map((o: any) => ({ name: text(o?.name, 40), value: text(o?.value, 60) }));
    if (!options.length || options.length > MAX_OPTIONS || options.some((o: any) => !o.name || !o.value)) {
      throw new BadRequestException("Completa el nombre y el valor de cada opción (por ejemplo, Talla: M)");
    }
    const key = options.map((o: any) => o.name.toLowerCase()).join("|");
    if (new Set(key.split("|")).size !== options.length) throw new BadRequestException("Hay dos opciones con el mismo nombre");
    if (names && names !== key) throw new BadRequestException("Todas las variantes deben tener las mismas opciones");
    names = key;
    const title = options.map((o: any) => o.value).join(" / ");
    if (seen.has(title.toLowerCase())) throw new BadRequestException(`La variante "${title}" está repetida`);
    seen.add(title.toLowerCase());
    const empty = v.price === undefined || v.price === null || v.price === "";
    const price = empty ? null : Number(v.price);
    if (price !== null && (!Number.isFinite(price) || price < 0)) throw new BadRequestException(`El precio de "${title}" no es válido`);
    const stock = Number(v.stock === "" || v.stock == null ? 0 : v.stock);
    if (!Number.isInteger(stock) || stock < 0) throw new BadRequestException(`El stock de "${title}" debe ser un número entero (0 o más)`);
    return {
      ...(v.id ? { id: String(v.id) } : {}),
      options, title,
      price: price === null ? null : money(price),
      stock,
      sku: text(v.sku, 60) || null,
      isActive: v.isActive !== false,
    };
  });
}

/** El stock del producto es la suma del de sus variantes activas. */
export const variantsStock = (variants: Array<{ stock: number; isActive: boolean }>) =>
  variants.reduce((n, v) => n + (v.isActive ? v.stock : 0), 0);

const WITH_VARIANTS = { category: true, shopVariants: { orderBy: { sortOrder: "asc" } } } as const;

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
    data.slug = this.slugify(data.slug || data.name) || `producto-${Date.now()}`;
    await this.assertCategory(tenantId, data.categoryId);
    const variants = dto?.shopVariants === undefined ? [] : normalizeVariants(dto.shopVariants);
    if (variants.length) data.stock = variantsStock(variants);
    return this.save(() =>
      this.prisma.product.create({
        data: {
          ...data,
          tenantId,
          ...(variants.length ? { shopVariants: { create: variants.map(({ id: _id, ...v }, sortOrder) => ({ ...v, sortOrder })) } } : {}),
        },
        include: WITH_VARIANTS,
      }),
    );
  }

  async findAll(tenantId: string, categoryId?: string, opts: { skip?: number; take?: number } = {}) {
    const where: any = { tenantId };
    if (categoryId) where.categoryId = categoryId;
    return this.prisma.product.findMany({ where, include: WITH_VARIANTS,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: Math.max(0, Math.floor(Number(opts.skip) || 0)),
      take: Math.min(500, Math.max(1, Math.floor(Number(opts.take) || 200))),
    });
  }

  async findById(id: string, tenantId: string) {
    const p = await this.prisma.product.findFirst({ where: { id, tenantId }, include: WITH_VARIANTS });
    if (!p) throw new NotFoundException("Product not found");
    return p;
  }

  private async assertExists(id: string, tenantId: string) {
    const p = await this.prisma.product.findFirst({ where: { id, tenantId }, select: { id: true } });
    if (!p) throw new NotFoundException("Product not found");
  }

  async update(id: string, tenantId: string, data: any) {
    const current = await this.prisma.product.findFirst({ where: { id, tenantId }, select: { price: true, shopVariants: { select: { id: true } } } });
    if (!current) throw new NotFoundException("Product not found");
    const clean = normalizeProductNumbers(this.pick(data, PRODUCT_FIELDS), { price: Number(current.price) });
    if (clean.name !== undefined) {
      clean.name = String(clean.name || "").trim();
      if (!clean.name) throw new BadRequestException("El nombre es obligatorio");
    }
    if (clean.slug !== undefined) {
      clean.slug = this.slugify(clean.slug) || this.slugify(clean.name || "");
      if (!clean.slug) delete clean.slug;
    }
    await this.assertCategory(tenantId, clean.categoryId);

    if (data?.shopVariants === undefined) {
      // Con variantes, el stock es la suma de ellas: no se pisa desde el campo del producto.
      if (current.shopVariants.length) delete clean.stock;
      return this.save(() => this.prisma.product.update({ where: { id }, data: clean, include: WITH_VARIANTS }));
    }

    const variants = normalizeVariants(data.shopVariants);
    const known = new Set(current.shopVariants.map((v) => v.id));
    const keep = variants.filter((v) => v.id && known.has(v.id)).map((v) => v.id as string);
    if (variants.length) clean.stock = variantsStock(variants);
    return this.save(() =>
      this.prisma.$transaction(async (tx) => {
        // Los pedidos ya hechos conservan el nombre de la variante aunque se borre.
        await tx.productVariant.deleteMany({ where: { productId: id, id: { notIn: keep } } });
        for (const [sortOrder, { id: variantId, ...v }] of variants.entries()) {
          if (variantId && known.has(variantId)) await tx.productVariant.update({ where: { id: variantId }, data: { ...v, sortOrder } });
          else await tx.productVariant.create({ data: { ...v, sortOrder, productId: id } });
        }
        return tx.product.update({ where: { id }, data: clean, include: WITH_VARIANTS });
      }),
    );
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
