// ARCHIVO GENERADO desde packages/shared/src/templates — no editar aquí.
// Ejecuta `npm run sync:templates -w apps/web` tras cambiar la fuente.

/**
 * Productos en vivo desde el catálogo de la tienda para las secciones de productos.
 * La misma lógica la usan el editor (vista previa) y el API (sitio publicado), así que
 * ambos muestran exactamente los mismos productos.
 *
 * Opciones en el contenido de la sección:
 *   source:          "manual" = lista elegida a mano; "catalog" = siempre de la tienda;
 *                    sin valor = de la tienda si tiene productos, si no la lista a mano.
 *   catalogCategory: "" todas · "featured" destacados · id de una categoría
 *   catalogSort:     "" destacados primero · "newest" · "price-asc" · "price-desc" · "name"
 *   catalogLimit:    cuántos mostrar (1–48, por defecto 12)
 *   hideSoldOut:     "true" para ocultar los agotados (stock 0)
 */

export interface CatalogProduct {
  id: string;
  name: string;
  slug?: string | null;
  price: unknown;
  comparePrice?: unknown;
  images?: unknown;
  description?: string | null;
  isActive?: boolean;
  isFeatured?: boolean;
  stock?: number | null;
  categoryId?: string | null;
  createdAt?: string | Date | null;
  /** Variantes activas o no (talla, color...), cada una con su stock y precio opcional. */
  shopVariants?: Array<{ price?: unknown; stock: number; isActive?: boolean }> | null;
}

/** Página propia de un producto dentro de la tienda. */
export const productPath = (slug: string) => `/producto/${slug}`;

/** Precio desde el que se vende: el menor de sus variantes activas, o el del producto. */
export function productPricing(p: Pick<CatalogProduct, "price" | "shopVariants">): { price: number; varies: boolean; hasVariants: boolean } {
  const base = Number(p.price);
  const variants = (p.shopVariants || []).filter((v) => v.isActive !== false);
  if (!variants.length) return { price: base, varies: false, hasVariants: false };
  const prices = variants.map((v) => (v.price == null || v.price === "" ? base : Number(v.price)));
  const price = Math.min(...prices);
  return { price, varies: Math.max(...prices) > price, hasVariants: true };
}

export interface CatalogItem {
  id: string;
  title: string;
  desc?: string;
  image: string;
  price: string;
  compareAt?: string;
  tag?: string;
  link?: string;
  /** Sin stock: se muestra como agotado y sin botón de compra. */
  soldOut?: boolean;
  /** Tiene variantes: se elige talla, color... en la página del producto. */
  hasVariants?: boolean;
  /** El precio cambia según la variante: se muestra "Desde". */
  priceFrom?: boolean;
}

export const CATALOG_DEFAULT_LIMIT = 12;

/** Secciones que pueden mostrar productos en vivo: `${variante}/${tipo}`. */
export const CATALOG_SECTIONS = new Set(["urban-noir/portfolio"]);

export function isCatalogSection(type: string, content: any): boolean {
  return CATALOG_SECTIONS.has(`${content?.variant || "generic"}/${type}`) && content?.source !== "manual";
}

const money = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(2) : "";
};

export function firstProductImage(images: unknown): string {
  if (typeof images === "string") return images;
  if (Array.isArray(images) && images.length) {
    const f = images[0] as any;
    return typeof f === "string" ? f : f?.url || f?.src || "";
  }
  if (images && typeof images === "object") return (images as any).url || (images as any).src || "";
  return "";
}

/** Productos que se muestran según las opciones de la sección (filtro, orden y cantidad). */
export function selectCatalogProducts(products: CatalogProduct[], c: any): CatalogProduct[] {
  const category = String(c?.catalogCategory || "");
  const hideSoldOut = c?.hideSoldOut === true || c?.hideSoldOut === "true";
  const limit = Math.min(48, Math.max(1, Number(c?.catalogLimit) || CATALOG_DEFAULT_LIMIT));
  const time = (p: CatalogProduct) => (p.createdAt ? new Date(p.createdAt).getTime() : 0);

  let list = (products || []).filter((p) => p && p.isActive !== false);
  if (category === "featured") list = list.filter((p) => p.isFeatured);
  else if (category) list = list.filter((p) => p.categoryId === category);
  if (hideSoldOut) list = list.filter((p) => p.stock == null || Number(p.stock) > 0);

  const sort = String(c?.catalogSort || "");
  list = [...list].sort((a, b) => {
    if (sort === "newest") return time(b) - time(a);
    if (sort === "price-asc") return Number(a.price) - Number(b.price);
    if (sort === "price-desc") return Number(b.price) - Number(a.price);
    if (sort === "name") return String(a.name).localeCompare(String(b.name), "es");
    // Por defecto: destacados primero y luego los más nuevos.
    return Number(!!b.isFeatured) - Number(!!a.isFeatured) || time(b) - time(a);
  });
  return list.slice(0, limit);
}

/** Producto → elemento de la sección (mismo id que el producto: el carrito funciona). */
export function catalogItem(p: CatalogProduct, resolveImage: (url: string) => string = (u) => u): CatalogItem {
  const { price, varies, hasVariants } = productPricing(p);
  const compare = p.comparePrice != null && p.comparePrice !== "" ? Number(p.comparePrice) : null;
  const soldOut = p.stock != null && Number(p.stock) <= 0;
  let tag: string | undefined;
  if (soldOut) tag = "Agotado";
  else if (compare != null && compare > price) tag = `-${Math.max(1, Math.round((1 - price / compare) * 100))}%`;
  else if (p.isFeatured) tag = "Nuevo";
  const desc = p.description ? (p.description.length > 60 ? `${p.description.slice(0, 60)}…` : p.description) : undefined;
  const img = firstProductImage(p.images);
  // %20 y no "+": placehold.co muestra el "+" tal cual ("Poncho+de+alpaca").
  const label = encodeURIComponent(String(p.name || "Producto").trim().slice(0, 40));
  return {
    id: p.id,
    title: p.name,
    desc,
    image: img ? resolveImage(img) : `https://placehold.co/600x800/111827/FFFFFF?text=${label || "Producto"}`,
    price: money(price),
    compareAt: compare != null && compare > price ? money(compare) : undefined,
    tag,
    ...(p.slug ? { link: productPath(p.slug) } : {}),
    ...(soldOut ? { soldOut: true } : {}),
    ...(hasVariants ? { hasVariants: true } : {}),
    ...(varies ? { priceFrom: true } : {}),
  };
}

/**
 * Contenido de la sección con los productos de la tienda ya puestos en `items`.
 * Si la sección es manual (o la tienda no tiene productos y no se exige el catálogo), no cambia.
 */
export function applyCatalogToContent(type: string, content: any, products: CatalogProduct[], resolveImage?: (url: string) => string, currencySymbol?: string): any {
  if (!isCatalogSection(type, content)) return content;
  const selected = selectCatalogProducts(products, content);
  if (selected.length === 0 && content?.source !== "catalog") return content; // sin productos: la lista a mano
  // Los precios salen de la tienda: el símbolo también (si cambió la moneda, no queda el "$" de la plantilla).
  return { ...content, ...(currencySymbol ? { currency: currencySymbol } : {}), items: selected.map((p) => catalogItem(p, resolveImage)) };
}

/**
 * Productos elegidos a mano: conservan su título, foto y precio, pero enlazan a su página y
 * respetan las variantes y el stock reales (sin esto se podía añadir al carrito sin elegir talla).
 */
export function linkManualItems(type: string, content: any, products: CatalogProduct[]): any {
  if (!CATALOG_SECTIONS.has(`${content?.variant || "generic"}/${type}`) || !Array.isArray(content?.items)) return content;
  const byId = new Map(products.map((p) => [p.id, p]));
  return {
    ...content,
    items: content.items.map((item: any) => {
      const p = byId.get(item?.id);
      if (!p) return item;
      const live = catalogItem(p);
      return { ...item, link: item.link || live.link, soldOut: live.soldOut, hasVariants: live.hasVariants, priceFrom: live.priceFrom };
    }),
  };
}
