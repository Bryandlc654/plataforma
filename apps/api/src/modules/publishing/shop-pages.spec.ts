import { Prisma } from "@prisma/client";
import { isUrbanNoirSite, productJsonLd, productSeo, renderShopCatalog, renderShopProduct, shopEnabled, toShopProduct, type ShopProduct } from "./shop-pages";

const product = (extra: Partial<ShopProduct> = {}): ShopProduct => ({
  id: "p1", name: "Camisa", slug: "camisa", price: 20, stock: 5, images: ["/a.jpg", "/b.jpg"], isActive: true, shopVariants: [], ...extra,
} as ShopProduct);
const opts = { base: "https://tienda.ec", symbol: "$", absoluteUrl: (u: string) => u };
const variants = [
  { id: "v1", title: "M", options: [{ name: "Talla", value: "M" }], price: null, stock: 0 },
  { id: "v2", title: "L", options: [{ name: "Talla", value: "L" }], price: 25, stock: 2 },
];

describe("páginas de la tienda", () => {
  it("solo se activa con Urban Noir o si el dueño la enciende (un menú de Food no es una tienda)", () => {
    const site = (variant: string, settings = {}) => ({ pages: [{ blocks: [{ content: { variant } }] }], tenant: { settings } });
    expect(shopEnabled(site("urban-noir"))).toBe(true);
    expect(shopEnabled(site("graduate"))).toBe(false);
    expect(isUrbanNoirSite({ pages: [{ blocks: [{ type: "checkout", content: { variant: "urban-noir" } }] }] })).toBe(false);
    expect(shopEnabled(site("graduate", { shop: { enabled: true } }))).toBe(true);
  });

  it("escapa lo que escribe el dueño, también dentro del script", () => {
    const evil = `</script><script>alert(1)</script>"`;
    const html = renderShopProduct({ ...opts, product: product({ name: evil, description: evil, shopVariants: [{ ...variants[1], title: evil, options: [{ name: evil, value: evil }] }] }) })
      + renderShopCatalog({ ...opts, title: "Tienda", products: [product({ name: evil })] });
    expect(html).not.toContain("<script>alert");
    expect(html.match(/<\/script>/g)).toHaveLength(2);
  });

  it("con variantes hay que elegir antes de añadir; sin stock no se puede comprar", () => {
    expect(renderShopProduct({ ...opts, product: product({ shopVariants: variants }) })).toMatch(/id="ks-add"[^>]* disabled/);
    expect(renderShopProduct({ ...opts, product: product({ stock: 0 }) })).not.toContain('id="ks-add" data');
  });

  it("datos estructurados: rango de precios y disponibilidad reales", () => {
    const info = { url: "https://tienda.ec/producto/camisa", currency: "USD", images: [], siteName: "Tienda" };
    expect(productJsonLd(product({ shopVariants: variants }), info).offers).toMatchObject({ "@type": "AggregateOffer", lowPrice: "20.00", highPrice: "25.00", availability: "https://schema.org/InStock" });
    expect(productJsonLd(product({ stock: 0 }), info).offers).toMatchObject({ "@type": "Offer", price: "20.00", availability: "https://schema.org/OutOfStock" });
  });

  it("usa el SEO del dueño y, si no hay, el nombre y la descripción", () => {
    expect(productSeo(product({ seoTitle: "Mi título", seoDesc: "Mi texto" }), "Tienda")).toEqual({ title: "Mi título", desc: "Mi texto" });
    expect(productSeo(product(), "Tienda")).toEqual({ title: "Camisa | Tienda", desc: "Compra Camisa en Tienda." });
    expect(productSeo(product({ description: "palabra ".repeat(60) }), "Tienda").desc.length).toBeLessThanOrEqual(155);
  });

  it("los precios de la base sobreviven a la copia del contenido", () => {
    const row = { ...product(), price: new Prisma.Decimal("19.90"), shopVariants: [{ ...variants[1], price: new Prisma.Decimal("24.50") }] };
    expect(renderShopProduct({ ...opts, product: structuredClone(toShopProduct(row)) })).toContain("$24.50");
  });
});
