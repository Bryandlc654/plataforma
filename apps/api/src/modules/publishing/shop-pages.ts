import { firstProductImage, productPath, productPricing, type CatalogProduct } from "@plataforma/shared";
import { escapeHtml } from "./seo-helpers";
import { SHOP_CSS } from "./shop-css.generated";

/**
 * Páginas de la tienda que dibuja el sistema en CUALQUIER plantilla: catálogo (/tienda) y
 * producto (/producto/<slug>). El checkout y el carrito reutilizan el marcado de Urban Noir.
 *
 * Usan utilidades de Tailwind compiladas y encerradas en `.ks-shop` (shop-css.generated.ts),
 * así no dependen de que la plantilla cargue Tailwind ni alteran su diseño. Si cambias las
 * clases de este archivo, del checkout o del carrito: `npm run build:shop-css -w apps/api`.
 */
export const CATALOG_PATH = "/tienda";
export const PRODUCT_PREFIX = "/producto/";
export const CHECKOUT_PATH = "/checkout";

export interface ShopVariant {
  id: string;
  options: unknown;
  title: string;
  price?: unknown;
  stock: number;
  isActive?: boolean;
}

export interface ShopProduct extends CatalogProduct {
  slug: string;
  sku?: string | null;
  seoTitle?: string | null;
  seoDesc?: string | null;
  shopVariants: ShopVariant[];
  category?: { id: string; name: string } | null;
}

/** Producto de la base con precios en número: los Decimal de Prisma no sobreviven a la copia del contenido. */
export function toShopProduct(row: any): ShopProduct {
  const num = (v: unknown) => (v == null ? null : Number(v));
  return {
    ...row,
    price: Number(row.price),
    comparePrice: num(row.comparePrice),
    shopVariants: (row.shopVariants || []).map((v: any) => ({ ...v, price: num(v.price) })),
  };
}

const e = (v: unknown) => escapeHtml(String(v ?? ""));
const money = (n: unknown) => (Math.round((Number(n) || 0) * 100) / 100).toFixed(2);
/** JSON dentro de <script>: "<" escapado para que un texto no pueda cerrar la etiqueta. */
export const scriptJson = (v: unknown) =>
  JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

/** El checkout usa el marcado de Urban Noir en todas las plantillas: no cuenta para saber cuál es la del sitio. */
export const isUrbanNoirSite = (site: any): boolean =>
  (site?.pages || []).some((p: any) => (p.blocks || []).some((b: any) => b?.type !== "checkout" && b?.content?.variant === "urban-noir"));

/**
 * ¿Este sitio vende? Urban Noir siempre fue tienda; en las demás plantillas lo activa el dueño
 * (tenant.settings.shop.enabled). No se deduce de tener productos: Klibix Food usa la misma tabla.
 */
export function shopEnabled(site: any): boolean {
  return isUrbanNoirSite(site) || site?.tenant?.settings?.shop?.enabled === true;
}

export function productImages(images: unknown): string[] {
  const list = Array.isArray(images) ? images.map((i) => firstProductImage([i])) : [firstProductImage(images)];
  return Array.from(new Set(list.filter(Boolean))).slice(0, 8);
}

/** Título y descripción para buscadores: los que escribió el dueño o unos a partir del producto. */
export function productSeo(p: ShopProduct, siteName: string) {
  const plain = String(p.description || "").replace(/\s+/g, " ").trim();
  const desc = plain.length > 155 ? `${plain.slice(0, 152).replace(/\s+\S*$/, "")}…` : plain;
  return {
    title: p.seoTitle?.trim() || `${p.name} | ${siteName}`,
    desc: p.seoDesc?.trim() || desc || `Compra ${p.name} en ${siteName}.`,
  };
}

/** Datos estructurados de producto (precio y disponibilidad para los buscadores). */
export function productJsonLd(p: ShopProduct, opts: { url: string; currency: string; images: string[]; siteName: string }) {
  const variants = p.shopVariants.filter((v) => v.isActive !== false);
  const prices = variants.length ? variants.map((v) => Number(v.price ?? p.price)) : [Number(p.price)];
  const inStock = variants.length ? variants.some((v) => v.stock > 0) : Number(p.stock) > 0;
  const common = {
    priceCurrency: opts.currency,
    availability: `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`,
    url: opts.url,
  };
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    ...(p.description ? { description: String(p.description).slice(0, 5000) } : {}),
    ...(opts.images.length ? { image: opts.images } : {}),
    ...(p.sku ? { sku: p.sku } : {}),
    offers: high > low
      ? { "@type": "AggregateOffer", lowPrice: money(low), highPrice: money(high), offerCount: variants.length, ...common }
      : { "@type": "Offer", price: money(low), ...common, seller: { "@type": "Organization", name: opts.siteName } },
  };
}

/** Estilos de la tienda: utilidades encerradas más el aspecto según la plantilla. */
export function shopStyles(primary: string, onPrimary: string): string {
  return `<style>${SHOP_CSS}
.ks-shop{--ks-p:${primary};--ks-on:${onPrimary};color:#111827;text-align:left}
.ks-shop a{text-decoration:none}
.ks-shop .ks-chip[aria-pressed="true"]{background:var(--ks-p);color:var(--ks-on);border-color:var(--ks-p)}
.ks-shop .ks-chip[data-out="1"]{opacity:.45;text-decoration:line-through}
.ks-shop [hidden]{display:none!important}
.ks-skin .bg-black{background-color:var(--ks-p)!important;color:var(--ks-on)!important}
.ks-skin .bg-black:hover{filter:brightness(.92)}
.ks-skin .border-black{border-color:rgba(17,24,39,.16)!important}
.ks-skin .uppercase{text-transform:none!important}
.ks-skin .tracking-widest,.ks-skin .tracking-wider,.ks-skin .tracking-tight{letter-spacing:normal!important}
.ks-skin .grayscale{filter:none!important}
.ks-skin input:not([type=radio]),.ks-skin select,.ks-skin textarea,.ks-skin button,.ks-skin a.bg-black,.ks-skin label.border,.ks-skin .ks-card-img{border-radius:10px}
</style>`;
}

export interface ShopRenderOptions {
  base: string;
  symbol: string;
  absoluteUrl: (u: string) => string;
}

export function renderShopCatalog(c: ShopRenderOptions & { title: string; products: ShopProduct[] }): string {
  const categories = new Map<string, string>();
  for (const p of c.products) if (p.category) categories.set(p.category.id, p.category.name);

  const cards = c.products
    .map((p) => {
      const { price, varies } = productPricing(p);
      const compare = Number(p.comparePrice) || 0;
      const img = productImages(p.images)[0];
      const badge = Number(p.stock) <= 0
        ? `<span class="absolute top-3 left-3 bg-white text-black text-xs font-bold px-2 py-1">Agotado</span>`
        : compare > price
          ? `<span class="absolute top-3 left-3 bg-black text-white text-xs font-bold px-2 py-1">-${Math.max(1, Math.round((1 - price / compare) * 100))}%</span>`
          : "";
      return `<a href="${e(c.base + productPath(p.slug))}" data-ks-card data-cat="${e(p.categoryId)}" data-name="${e(`${p.name} ${p.category?.name || ""}`)}" class="block text-black">
        <div class="ks-card-img relative overflow-hidden bg-gray-100 mb-3" style="aspect-ratio:4/5">
          ${img ? `<img src="${e(c.absoluteUrl(img))}" alt="${e(p.name)}" loading="lazy" class="absolute inset-0 w-full h-full object-cover">` : ""}
          ${badge}
        </div>
        <h2 class="font-bold text-base">${e(p.name)}</h2>
        <p class="text-sm mt-1">${varies ? "Desde " : ""}<span class="font-bold">${e(c.symbol)}${money(price)}</span>${compare > price ? ` <span class="text-gray-400 line-through">${e(c.symbol)}${money(compare)}</span>` : ""}</p>
      </a>`;
    })
    .join("");

  const chip = (id: string, label: string, on = false) =>
    `<button type="button" data-ks-cat="${e(id)}" aria-pressed="${on}" class="ks-chip border border-black px-4 py-2 text-sm bg-white text-black">${e(label)}</button>`;

  return `<main class="bg-white pt-36 pb-16" style="min-height:60vh">
  <div class="max-w-6xl mx-auto px-4 sm:px-6">
    <h1 class="font-display font-bold text-4xl mb-6">${e(c.title)}</h1>
    ${c.products.length ? `
    <div class="flex flex-wrap items-center gap-2 mb-8">
      <input id="ks-search" type="search" placeholder="Buscar productos" aria-label="Buscar productos" class="border border-black bg-white px-4 py-2 text-sm w-full sm:w-64">
      ${categories.size > 1 ? chip("", "Todo", true) + [...categories].map(([id, name]) => chip(id, name)).join("") : ""}
    </div>
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">${cards}</div>
    <p id="ks-none" hidden class="text-gray-500 text-center py-16">No encontramos productos con esa búsqueda.</p>` : `<p class="text-gray-500 text-center py-16">Pronto habrá productos aquí.</p>`}
  </div>
</main>
<script>(function(){
  var cards=[].slice.call(document.querySelectorAll("[data-ks-card]")),chips=[].slice.call(document.querySelectorAll("[data-ks-cat]")),q=document.getElementById("ks-search"),none=document.getElementById("ks-none"),cat="";
  if(!q)return;
  function norm(s){return String(s||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"")}
  function apply(){var t=norm(q.value).trim(),n=0;cards.forEach(function(c){var ok=(!cat||c.getAttribute("data-cat")===cat)&&(!t||norm(c.getAttribute("data-name")).indexOf(t)>-1);c.hidden=!ok;if(ok)n++});none.hidden=n>0}
  q.addEventListener("input",apply);
  chips.forEach(function(b){b.addEventListener("click",function(){cat=b.getAttribute("data-ks-cat");chips.forEach(function(x){x.setAttribute("aria-pressed",String(x===b))});apply()})});
})()</script>`;
}

const optionsOf = (v: ShopVariant): Array<{ name: string; value: string }> =>
  (Array.isArray(v.options) ? v.options : []).map((o: any) => ({ name: String(o?.name ?? ""), value: String(o?.value ?? "") }));

export function renderShopProduct(c: ShopRenderOptions & { product: ShopProduct }): string {
  const p = c.product;
  const images = productImages(p.images).map(c.absoluteUrl);
  const variants = p.shopVariants.filter((v) => v.isActive !== false);
  const { price, varies } = productPricing(p);
  const compare = Number(p.comparePrice) || 0;
  const data = {
    stock: Math.max(0, Number(p.stock) || 0),
    symbol: c.symbol,
    variants: variants.map((v) => ({
      id: v.id,
      title: v.title,
      price: Number(v.price ?? p.price),
      stock: Math.max(0, v.stock),
      values: optionsOf(v).map((o) => o.value),
    })),
  };
  // Opciones en el orden en que se crearon: [{ name: "Talla", values: ["S", "M"] }]
  const options: Array<{ name: string; values: string[] }> = [];
  for (const v of variants) {
    optionsOf(v).forEach((o, i) => {
      const opt = (options[i] ||= { name: o.name, values: [] });
      if (!opt.values.includes(o.value)) opt.values.push(o.value);
    });
  }
  const hasVariants = variants.length > 0;
  const soldOut = hasVariants ? data.variants.every((v) => v.stock <= 0) : data.stock <= 0;

  const optionsHtml = options
    .map((o, i) => `<fieldset class="mb-5"><legend class="text-sm font-bold mb-2">${e(o.name)}</legend><div class="flex flex-wrap gap-2">${o.values
      .map((v) => `<button type="button" data-ks-opt="${i}" data-value="${e(v)}" aria-pressed="false" class="ks-chip border border-black bg-white text-black px-4 py-2 text-sm">${e(v)}</button>`)
      .join("")}</div></fieldset>`)
    .join("");

  return `<main class="bg-white pt-36 pb-16">
  <div class="max-w-6xl mx-auto px-4 sm:px-6">
    <nav aria-label="Ruta" class="text-sm text-gray-500 mb-6"><a href="${e(c.base + CATALOG_PATH)}" class="underline">Tienda</a>${p.category ? ` / ${e(p.category.name)}` : ""}</nav>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-10">
      <div>
        <div class="ks-card-img relative overflow-hidden bg-gray-100" style="aspect-ratio:4/5">${images.length ? `<img id="ks-main" src="${e(images[0])}" alt="${e(p.name)}" class="absolute inset-0 w-full h-full object-cover">` : ""}</div>
        ${images.length > 1 ? `<div class="flex flex-wrap gap-2 mt-3">${images.map((src, i) => `<button type="button" data-ks-img="${e(src)}" aria-label="Foto ${i + 1}" class="border border-black overflow-hidden bg-white" style="width:64px;height:80px"><img src="${e(src)}" alt="" loading="lazy" class="w-full h-full object-cover"></button>`).join("")}</div>` : ""}
      </div>
      <div>
        <h1 class="font-display font-bold text-3xl mb-3">${e(p.name)}</h1>
        <p class="text-2xl font-bold mb-6"><span id="ks-price">${varies ? "Desde " : ""}${e(c.symbol)}${money(price)}</span>${compare > price ? ` <span id="ks-compare" data-v="${compare}" class="text-base font-normal text-gray-400 line-through">${e(c.symbol)}${money(compare)}</span>` : ""}</p>
        ${optionsHtml}
        ${soldOut ? `<p class="border border-black bg-gray-50 p-4 text-center font-bold">Agotado</p>` : `
        <div class="flex gap-3 items-center mt-6">
          <label class="text-sm font-bold" for="ks-qty">Cantidad</label>
          <input id="ks-qty" type="number" min="1" max="${Math.max(1, data.stock)}" value="1" inputmode="numeric" class="border border-black bg-white px-3 py-2 text-sm w-20">
          <span id="ks-stock" role="status" class="text-sm text-gray-500"></span>
        </div>
        <button type="button" id="ks-add" data-add-cart data-id="${e(p.id)}" data-title="${e(p.name)}" data-price="${money(p.price)}" data-image="${e(images[0])}" data-qty-from="ks-qty"${hasVariants ? " disabled" : ""} class="mt-5 w-full bg-black text-white font-bold py-4 uppercase tracking-widest text-sm">${hasVariants ? "Elige una opción" : "Añadir al carrito"}</button>`}
        ${p.description ? `<div class="mt-8 text-gray-700 leading-relaxed">${e(p.description).replace(/\r?\n/g, "<br>")}</div>` : ""}
      </div>
    </div>
  </div>
</main>
<script>(function(){
  var d=${scriptJson(data)},sel=[],opts=[].slice.call(document.querySelectorAll("[data-ks-opt]"));
  var add=document.getElementById("ks-add"),qty=document.getElementById("ks-qty"),st=document.getElementById("ks-stock"),pr=document.getElementById("ks-price"),cmp=document.getElementById("ks-compare"),main=document.getElementById("ks-main");
  [].forEach.call(document.querySelectorAll("[data-ks-img]"),function(b){b.addEventListener("click",function(){if(main)main.src=b.getAttribute("data-ks-img")})});
  function stockNote(n){if(st)st.textContent=n>0&&n<=5?(n===1?"Queda 1":"Quedan "+n):""}
  if(!d.variants.length){stockNote(d.stock);return}
  var count=d.variants[0].values.length;
  function match(values){return d.variants.filter(function(v){return values.every(function(x,i){return x==null||v.values[i]===x})})}
  function paint(){
    opts.forEach(function(b){
      var i=Number(b.getAttribute("data-ks-opt")),val=b.getAttribute("data-value"),t=[];
      for(var k=0;k<count;k++)t[k]=k===i?val:(sel[k]==null?null:sel[k]);
      b.setAttribute("aria-pressed",String(sel[i]===val));
      b.setAttribute("data-out",match(t).some(function(v){return v.stock>0})?"0":"1");
    });
    if(!add)return;
    var full=true,now=[];for(var j=0;j<count;j++){now[j]=sel[j];if(sel[j]==null)full=false}
    var v=full?match(now)[0]:null;
    add.disabled=!v||v.stock<=0;
    add.textContent=!full?"Elige una opción":!v?"Combinación no disponible":v.stock<=0?"Agotado":"Añadir al carrito";
    if(!v){add.removeAttribute("data-variant-id");stockNote(0);return}
    add.setAttribute("data-variant-id",v.id);add.setAttribute("data-variant-title",v.title);add.setAttribute("data-price",v.price.toFixed(2));
    pr.textContent=d.symbol+v.price.toFixed(2);if(cmp)cmp.hidden=Number(cmp.getAttribute("data-v"))<=v.price;
    qty.max=Math.max(1,v.stock);if(Number(qty.value)>v.stock)qty.value=Math.max(1,v.stock);
    stockNote(v.stock);
  }
  opts.forEach(function(b){b.addEventListener("click",function(){var i=Number(b.getAttribute("data-ks-opt")),val=b.getAttribute("data-value");sel[i]=sel[i]===val?null:val;paint()})});
  /* Una opción con un solo valor se elige sola. */
  for(var o=0;o<count;o++){var vals={};d.variants.forEach(function(v){vals[v.values[o]]=1});var ks=Object.keys(vals);if(ks.length===1)sel[o]=ks[0]}
  paint();
})()</script>`;
}
