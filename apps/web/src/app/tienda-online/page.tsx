import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  BarChart3,
  Boxes,
  Check,
  CreditCard,
  Globe,
  Lock,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  Ticket,
  X,
} from "lucide-react";
import Reveal from "@/components/landing/reveal";
import {
  FaqList,
  JsonLd,
  PrimaryCta,
  REGISTER_SHOP,
  SITE_URL,
  SiteFooter,
  SiteHeader,
  SpinningBadge,
  display,
  faqJsonLd,
  type FaqItem,
} from "@/components/landing/site";

/*
 * Landing SEO de Klibix Shop (tienda online).
 * Keyword principal: "crear tienda online".
 * Secundarias: "tienda online Ecuador", "vender por internet", "tienda virtual", "pagos en línea".
 * Precios: copia de DEFAULT_PLANS (packages/shared/src/constants).
 */

const URL = `${SITE_URL}/tienda-online`;
const TITLE = "Crear tienda online en Ecuador con Payphone | Klibix";
const DESCRIPTION =
  "Crea tu tienda online en Ecuador sin programar: catálogo con variantes y stock, carrito, cupones, pagos con tarjeta, PayPal y Payphone, dominio propio y SEO. Prueba 3 días gratis, sin tarjeta.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: ["crear tienda online", "tienda online Ecuador", "tienda virtual", "vender por internet", "pagos en línea", "crear tienda online gratis", "plataforma de ecommerce"],
  alternates: { canonical: URL },
  openGraph: {
    type: "website",
    url: URL,
    siteName: "Klibix",
    locale: "es_EC",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${SITE_URL}/images/landing/tienda-ropa.jpg`, width: 1200, height: 800, alt: "Tienda online creada con Klibix" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const IMG = "/images/landing";

const PERKS = ["Pagos con tarjeta", "PayPal", "Payphone", "Cupones de descuento", "Dominio propio", "SEO", "Botón de WhatsApp", "Control de stock", "Variantes de producto", "Blog", "Analítica", "App móvil"];

const STEPS = [
  { title: "Crea tu cuenta", text: "Con tu correo. Sin tarjeta y en menos de un minuto." },
  { title: "Elige una plantilla", text: "Diseños pensados para vender. Cambia colores, fotos y textos." },
  { title: "Sube tus productos", text: "Fotos, precios, tallas, colores y stock. Organízalos por categoría." },
  { title: "Comparte y vende", text: "Publica con tu dominio y comparte el enlace en redes y WhatsApp." },
];

const NICHES = [
  { label: "Moda y ropa", img: `${IMG}/moda-producto.jpg`, span: "md:col-span-2 md:row-span-2" },
  { label: "Tecnología", img: `${IMG}/producto-audifonos.jpg`, span: "" },
  { label: "Accesorios", img: `${IMG}/producto-reloj.jpg`, span: "" },
  { label: "Tiendas de barrio", img: `${IMG}/tienda-abierta.jpg`, span: "" },
  { label: "Regalos y detalles", img: `${IMG}/bolsas-compras.jpg`, span: "" },
];

const VS = [
  { pain: "Respondes \"¿precio?\" cien veces al día", fix: "Precios, tallas y stock visibles para todos, siempre" },
  { pain: "Los pedidos se pierden entre mensajes", fix: "Cada pedido queda registrado en tu panel" },
  { pain: "Solo vendes cuando estás conectado", fix: "Tu tienda vende las 24 horas, también mientras duermes" },
  { pain: "Cobras por transferencia y verificas a mano", fix: "Pagos en línea con tarjeta, PayPal o Payphone" },
  { pain: "Dependes del algoritmo de las redes", fix: "Te encuentran en Google con tu propio dominio" },
];

const PLANS = [
  {
    name: "Pro",
    price: "29.99",
    tagline: "Para negocios que quieren vender y aparecer en Google.",
    features: ["3 sitios web", "Dominio personalizado", "SEO avanzado", "Formularios y leads ilimitados", "Integración con WhatsApp", "Google Analytics y Meta Pixel"],
    highlight: true,
  },
  {
    name: "Business",
    price: "79.99",
    tagline: "Para empresas con varias marcas o equipos.",
    features: ["10 sitios web", "Dominio personalizado", "Roles avanzados para tu equipo", "API pública y webhooks", "Marca blanca", "Soporte prioritario"],
  },
];

const FAQ: FaqItem[] = [
  {
    q: "¿Cómo creo mi tienda online con Klibix?",
    a: "Creas tu cuenta, eliges una plantilla, subes tus productos con fotos, precios y variantes, y publicas. No necesitas saber programar ni contratar a un desarrollador.",
  },
  {
    q: "¿Cuánto cuesta tener una tienda online?",
    a: "Puedes probar gratis durante 3 días, sin tarjeta. Luego el plan Pro cuesta $29.99 al mes y el plan Business $79.99 al mes, en dólares. Sin costo de instalación.",
  },
  {
    q: "¿Qué métodos de pago puedo recibir?",
    a: "Pagos en línea con tarjeta a través de Payphone y PayPal. También puedes recibir pedidos por WhatsApp y coordinar el pago con tu cliente.",
  },
  {
    q: "¿Puedo vender productos con tallas, colores y stock?",
    a: "Sí. Cada producto puede tener variantes y control de stock, para que no vendas lo que ya no tienes.",
  },
  {
    q: "¿Puedo usar mi propio dominio?",
    a: "Sí. Conectas un dominio que ya tienes o compras uno nuevo desde el panel. Mientras tanto, tu tienda funciona con un subdominio gratuito y con certificado de seguridad (HTTPS).",
  },
  {
    q: "¿Mi tienda aparecerá en Google?",
    a: "Klibix genera automáticamente sitemap, títulos y descripciones, y te deja ajustar el SEO de cada página y producto. Con el blog puedes atraer más visitas. El posicionamiento también depende de tu contenido y tu competencia.",
  },
  {
    q: "¿Puedo crear cupones de descuento?",
    a: "Sí. Crea códigos de descuento para lanzamientos, fechas especiales o clientes frecuentes y compártelos en tus redes.",
  },
];

/** Collage del hero: productos con etiqueta de precio y notificaciones de venta. */
function HeroCollage() {
  return (
    <div className="relative mx-auto h-[560px] w-full max-w-[560px]" aria-hidden>
      {/* Producto grande */}
      <div className="absolute left-[8%] top-0 w-[58%]">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-2xl">
          <Image src={`${IMG}/moda-producto.jpg`} alt="" fill sizes="320px" className="object-cover" priority />
        </div>
        <span className="absolute -right-5 top-8 rotate-6 rounded-full bg-[#f29200] px-4 py-2 font-display text-lg font-extrabold text-[#201b51] shadow-lg">
          $39.90
        </span>
      </div>

      {/* Producto pequeño 1 */}
      <div className="absolute right-0 top-16 w-[36%]">
        <div className="anim-float-slow">
          <div className="rotate-3 rounded-[1.5rem] bg-white p-2 shadow-xl">
            <div className="relative aspect-square overflow-hidden rounded-2xl">
              <Image src={`${IMG}/producto-audifonos.jpg`} alt="" fill sizes="200px" className="object-cover" priority />
            </div>
            <div className="flex items-center justify-between px-1.5 pb-1 pt-2">
              <span className="text-xs font-bold text-[#201b51]">Audífonos</span>
              <span className="text-xs font-bold text-[#b36b00]">$59.00</span>
            </div>
          </div>
        </div>
      </div>

      {/* Producto pequeño 2 */}
      <div className="absolute bottom-6 left-0 w-[34%]">
        <div className="anim-float">
          <div className="-rotate-6 rounded-[1.5rem] bg-white p-2 shadow-xl">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100">
              <Image src={`${IMG}/producto-reloj.jpg`} alt="" fill sizes="200px" className="object-cover" priority />
            </div>
            <div className="flex items-center justify-between px-1.5 pb-1 pt-2">
              <span className="text-xs font-bold text-[#201b51]">Reloj</span>
              <span className="text-xs font-bold text-[#b36b00]">$89.00</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pago aprobado */}
      <div className="absolute bottom-24 right-2 w-60 sm:right-0">
        <div className="anim-float-x">
          <div className="rounded-2xl bg-[#201b51] p-4 text-white shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400 text-[#201b51]">
                <Check className="h-5 w-5" strokeWidth={3} />
              </span>
              <div>
                <p className="text-sm font-bold">Pago aprobado</p>
                <p className="text-xs text-white/60">Pedido #1042 · Tarjeta</p>
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between border-t border-white/10 pt-3">
              <span className="text-xs text-white/60">Total</span>
              <span className="font-display text-2xl font-extrabold text-[#f29200]">$98.90</span>
            </div>
          </div>
        </div>
      </div>

      {/* Toast nuevo pedido */}
      <div className="absolute -top-2 right-6 hidden items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#201b51] shadow-lg ring-1 ring-black/5 sm:flex">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </span>
        Nueva venta, hace 2 min
      </div>

      <SpinningBadge text="Tu tienda abierta 24/7 • " size={112} className="absolute bottom-0 right-[38%] text-[#201b51]">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f29200] text-[#201b51]">
          <ShoppingBag className="h-6 w-6" />
        </span>
      </SpinningBadge>
    </div>
  );
}

export default function TiendaOnlinePage() {
  return (
    <div className={`${display.variable} bg-[#f4f1ec] text-slate-800`}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "SoftwareApplication",
              name: "Klibix Shop",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              url: URL,
              description: DESCRIPTION,
              offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: "29.99", highPrice: "79.99", offerCount: 2 },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Crear tienda online", item: URL },
              ],
            },
            faqJsonLd(FAQ),
          ],
        }}
      />
      <SiteHeader cta={{ href: REGISTER_SHOP, label: "Crear mi tienda" }} />

      <main className="overflow-x-clip">
        {/* Hero */}
        <section className="relative">
          <div className="pointer-events-none absolute -left-32 top-20 h-96 w-96 rounded-full bg-[#b5aacf]/40 blur-3xl" />
          <div className="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full bg-[#f29200]/20 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:pb-28 lg:pt-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-[#201b51] shadow-sm ring-1 ring-black/5">
                <Store className="h-4 w-4 text-[#f29200]" aria-hidden />
                Klibix Shop · Tienda online
              </p>
              <h1 className="mt-6 font-display text-[2.75rem] font-extrabold leading-[0.95] tracking-tight text-[#201b51] sm:text-6xl lg:text-7xl">
                Crea tu{" "}
                <span className="relative inline-block">
                  tienda online
                  <svg viewBox="0 0 300 20" className="absolute -bottom-2 left-0 h-4 w-full text-[#f29200]" preserveAspectRatio="none" aria-hidden>
                    <path d="M3 14 C 60 3, 120 3, 180 9 S 270 16, 297 6" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
                  </svg>
                </span>{" "}
                en Ecuador y vende las 24 horas
              </h1>
              <p className="mt-8 max-w-xl text-lg leading-relaxed text-slate-600">
                Deja de vender solo por mensajes. Ten tu propia tienda con catálogo, carrito y pagos en línea, con tu dominio y
                lista para aparecer en Google. Sin programar y sin comisión por venta.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <PrimaryCta href={REGISTER_SHOP}>Crear mi tienda gratis</PrimaryCta>
                <a
                  href="#funciones"
                  className="inline-flex items-center justify-center rounded-xl bg-white px-6 py-3.5 font-semibold text-[#201b51] shadow-sm ring-1 ring-black/5 transition hover:shadow-md"
                >
                  Ver funciones
                </a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-600">
                {["3 días gratis", "Sin tarjeta de crédito", "Sin comisión por venta"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-[#f29200]" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <HeroCollage />
          </div>
        </section>

        {/* Cinta */}
        <div className="border-y-2 border-[#201b51] bg-[#f29200] py-3.5 text-[#201b51]" aria-hidden>
          <div className="flex w-max anim-marquee">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0 items-center">
                {PERKS.map((p) => (
                  <span key={p} className="flex items-center text-lg font-bold uppercase tracking-wide">
                    <span className="px-5">{p}</span>
                    <Sparkles className="h-4 w-4" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Redes vs tienda */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <Reveal>
              <div className="relative">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] sm:aspect-[5/5]">
                  <Image
                    src={`${IMG}/emprendedora-caja.jpg`}
                    alt="Emprendedora gestionando las ventas de su tienda online"
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <div className="absolute -bottom-6 -right-2 rotate-3 rounded-2xl bg-white p-4 shadow-2xl sm:-right-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Hoy en tu tienda</p>
                  <div className="mt-2 flex items-end gap-1.5" aria-hidden>
                    {[40, 65, 35, 80, 55, 95, 70].map((h, i) => (
                      <span key={i} className="w-4 origin-bottom rounded-t bg-[#201b51]" style={{ height: `${h * 0.6}px`, opacity: 0.35 + i * 0.1 }} />
                    ))}
                  </div>
                  <p className="mt-2 font-display text-xl font-extrabold text-[#201b51]">12 pedidos</p>
                </div>
              </div>
            </Reveal>
            <div>
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
                Vender por redes cansa. <span className="text-[#f29200]">Tu tienda trabaja sola.</span>
              </h2>
              <ul className="mt-10 space-y-4">
                {VS.map((v) => (
                  <li key={v.pain} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                    <p className="flex items-start gap-2 text-sm text-slate-400 line-through decoration-red-300">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden />
                      {v.pain}
                    </p>
                    <p className="mt-1.5 flex items-start gap-2 font-semibold text-[#201b51]">
                      <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#f29200]" aria-hidden />
                      {v.fix}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Bento */}
        <section id="funciones" className="scroll-mt-20 bg-[#201b51] py-24 text-white sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight sm:text-6xl">
                Todo para vender por internet, <span className="text-[#f29200]">en un solo lugar</span>
              </h2>
              <p className="max-w-lg text-lg text-white/65 lg:justify-self-end">
                Sin plugins, sin servidores y sin pagar cinco herramientas distintas. Tu tienda virtual lista para recibir pagos.
              </p>
            </div>

            <div className="mt-14 grid auto-rows-[minmax(200px,auto)] gap-5 md:grid-cols-6">
              {/* Catálogo */}
              <article className="rounded-[2rem] bg-white p-7 text-[#201b51] md:col-span-3 md:row-span-2">
                <div className="flex items-center gap-2">
                  <Boxes className="h-6 w-6 text-[#f29200]" aria-hidden />
                  <h3 className="font-display text-2xl font-bold">Catálogo con variantes y stock</h3>
                </div>
                <p className="mt-1 text-slate-600">Tallas, colores y cantidades. Cuando se agota, deja de venderse solo.</p>
                <div className="mt-6 grid grid-cols-[120px_1fr] gap-5 rounded-2xl bg-[#f4f1ec] p-4 sm:grid-cols-[160px_1fr]" aria-hidden>
                  <div className="relative aspect-square overflow-hidden rounded-xl">
                    <Image src={`${IMG}/tienda-ropa.jpg`} alt="" fill sizes="160px" className="object-cover" />
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold">Chaqueta urbana</p>
                    <p className="font-display text-2xl font-extrabold text-[#b36b00]">$49.90</p>
                    <div className="mt-3 flex gap-1.5">
                      {["S", "M", "L", "XL"].map((s, i) => (
                        <span
                          key={s}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${i === 1 ? "bg-[#201b51] text-white" : i === 3 ? "bg-white text-slate-300 line-through" : "bg-white ring-1 ring-slate-200"}`}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 flex gap-1.5">
                      {["#201b51", "#f29200", "#9181ba"].map((c) => (
                        <span key={c} className="h-6 w-6 rounded-full ring-2 ring-white" style={{ background: c }} />
                      ))}
                    </div>
                    <p className="mt-3 text-xs font-semibold text-red-500">¡Quedan 4!</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#201b51] px-5 py-3.5 text-sm font-semibold text-white" aria-hidden>
                  <span className="flex items-center gap-2">
                    <ShoppingCart className="h-4 w-4 text-[#f29200]" /> Agregar al carrito
                  </span>
                  <span>→</span>
                </div>
              </article>

              {/* Pagos */}
              <article className="rounded-[2rem] bg-[#f29200] p-7 text-[#201b51] md:col-span-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-6 w-6" aria-hidden />
                  <h3 className="font-display text-2xl font-bold">Cobra en línea</h3>
                </div>
                <p className="mt-1 font-medium text-[#201b51]/80">Tarjeta de crédito y débito con Payphone, y pagos con PayPal. El dinero va a tu cuenta.</p>
                <div className="mt-5 flex flex-wrap gap-2" aria-hidden>
                  {["Payphone", "PayPal", "Tarjeta", "WhatsApp"].map((p) => (
                    <span key={p} className="rounded-xl bg-white/90 px-3.5 py-2 text-sm font-bold">
                      {p}
                    </span>
                  ))}
                </div>
              </article>

              {/* Cupones */}
              <article className="relative overflow-hidden rounded-[2rem] bg-white/5 p-7 ring-1 ring-white/10 md:col-span-3">
                <div className="flex items-center gap-2">
                  <Ticket className="h-6 w-6 text-[#f29200]" aria-hidden />
                  <h3 className="font-display text-2xl font-bold">Cupones de descuento</h3>
                </div>
                <p className="mt-1 text-white/65">Lanzamientos, fechas especiales o clientes frecuentes.</p>
                <div className="relative mt-5 flex max-w-xs items-stretch overflow-hidden rounded-2xl bg-[#f4f1ec] text-[#201b51]" aria-hidden>
                  <div className="flex flex-col justify-center bg-[#f29200] px-4 font-display text-2xl font-extrabold">-10%</div>
                  <div className="border-l-2 border-dashed border-[#201b51]/30 px-4 py-3">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">Código</p>
                    <p className="font-mono text-lg font-bold">BIENVENIDA10</p>
                  </div>
                  <span className="absolute -top-3 left-[68px] h-6 w-6 rounded-full bg-[#201b51]" />
                  <span className="absolute -bottom-3 left-[68px] h-6 w-6 rounded-full bg-[#201b51]" />
                </div>
              </article>

              {/* Dominio */}
              <article className="rounded-[2rem] bg-white/5 p-7 ring-1 ring-white/10 md:col-span-2">
                <Globe className="h-6 w-6 text-[#f29200]" aria-hidden />
                <h3 className="mt-3 font-display text-2xl font-bold">Tu dominio propio</h3>
                <div className="mt-4 flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#201b51]" aria-hidden>
                  <Lock className="h-3.5 w-3.5 text-emerald-600" />
                  tumarca.com
                </div>
                <p className="mt-3 text-sm text-white/60">Con certificado HTTPS incluido.</p>
              </article>

              {/* SEO */}
              <article className="rounded-[2rem] bg-white p-7 text-[#201b51] md:col-span-2">
                <Search className="h-6 w-6 text-[#f29200]" aria-hidden />
                <h3 className="mt-3 font-display text-2xl font-bold">Lista para Google</h3>
                <div className="mt-4 rounded-xl border border-slate-200 p-3 text-left" aria-hidden>
                  <p className="text-[11px] text-slate-500">tumarca.com › chaquetas</p>
                  <p className="text-sm font-semibold text-[#1a0dab]">Chaquetas urbanas | Tu Marca</p>
                  <p className="text-[11px] leading-snug text-slate-600">Envíos a todo el país. Paga con tarjeta o PayPal…</p>
                </div>
              </article>

              {/* WhatsApp + Analítica */}
              <article className="rounded-[2rem] bg-white/5 p-7 ring-1 ring-white/10 md:col-span-2">
                <div className="flex gap-3">
                  <MessageCircle className="h-6 w-6 text-[#25d366]" aria-hidden />
                  <BarChart3 className="h-6 w-6 text-[#f29200]" aria-hidden />
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold">WhatsApp y analítica</h3>
                <p className="mt-1 text-sm text-white/60">Botón de WhatsApp, visitas, Google Analytics y Meta Pixel para tus campañas.</p>
                <div className="mt-4 flex h-14 items-end gap-1.5" aria-hidden>
                  {[30, 50, 40, 70, 55, 85, 100].map((h, i) => (
                    <span key={i} className="flex-1 rounded-t bg-[#f29200]" style={{ height: `${h}%`, opacity: 0.4 + i * 0.09 }} />
                  ))}
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Pasos */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
              Tu tienda virtual, <span className="italic text-[#f29200]">en 4 pasos</span>
            </h2>
            <ol className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
              <div className="absolute left-0 right-0 top-8 hidden h-0.5 border-t-2 border-dashed border-[#201b51]/20 md:block" aria-hidden />
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative text-center">
                  <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#201b51] font-display text-2xl font-extrabold text-[#f29200] shadow-lg [transform:rotate(-6deg)]">
                    {i + 1}
                  </span>
                  <h3 className="mt-6 font-display text-xl font-bold text-[#201b51]">{s.title}</h3>
                  <p className="mx-auto mt-2 max-w-[240px] text-slate-600">{s.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-14 text-center">
              <PrimaryCta href={REGISTER_SHOP}>Empezar ahora</PrimaryCta>
            </div>
          </div>
        </section>

        {/* Nichos */}
        <section className="bg-white py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
                Una tienda online para lo que vendas
              </h2>
              <p className="max-w-sm text-slate-600">Ropa, tecnología, accesorios, cosmética, regalos, repuestos o productos artesanales.</p>
            </div>
            <div className="mt-12 grid auto-rows-[220px] grid-cols-2 gap-4 md:grid-cols-4">
              {NICHES.map((n, i) => (
                <Reveal key={n.label} delay={i * 80} className={`${n.span} ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
                  <figure className="group relative h-full overflow-hidden rounded-[2rem]">
                    <Image
                      src={n.img}
                      alt={`Tienda online de ${n.label.toLowerCase()}`}
                      fill
                      sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
                      className="object-cover transition duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#120f33]/80 via-transparent to-transparent" />
                    <figcaption className="absolute bottom-4 left-4 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#201b51]">{n.label}</figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Precios */}
        <section id="precios" className="scroll-mt-20 py-24 sm:py-32">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-display text-4xl font-extrabold tracking-tight text-[#201b51] sm:text-6xl">Sin comisión por venta</h2>
              <p className="mt-4 text-lg text-slate-600">Una mensualidad fija en dólares. Lo que vendes es tuyo. Prueba 3 días gratis, sin tarjeta.</p>
            </div>
            <div className="mt-14 grid gap-6 md:grid-cols-2">
              {PLANS.map((p) => (
                <div
                  key={p.name}
                  className={`relative flex flex-col rounded-[2rem] p-9 ${p.highlight ? "bg-[#201b51] text-white shadow-2xl" : "bg-white text-[#201b51] ring-1 ring-black/5"}`}
                >
                  {p.highlight ? (
                    <span className="absolute -top-4 right-8 -rotate-3 rounded-full bg-[#f29200] px-4 py-1.5 text-sm font-bold text-[#201b51]">Más elegido</span>
                  ) : null}
                  <div className="flex items-center gap-2">
                    <Package className="h-5 w-5 text-[#f29200]" aria-hidden />
                    <p className="font-display text-2xl font-bold">{p.name}</p>
                  </div>
                  <p className={`mt-1 text-sm ${p.highlight ? "text-white/65" : "text-slate-600"}`}>{p.tagline}</p>
                  <p className="mt-6 font-display">
                    <span className="text-6xl font-extrabold">${p.price}</span>
                    <span className={p.highlight ? "text-white/60" : "text-slate-500"}> /mes</span>
                  </p>
                  <ul className="mt-7 space-y-3">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2.5">
                        <Check className="h-5 w-5 shrink-0 text-[#f29200]" aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={REGISTER_SHOP}
                    className={`mt-9 rounded-xl px-5 py-3.5 text-center font-semibold transition ${p.highlight ? "bg-[#f29200] text-[#201b51] hover:bg-[#f7a41a]" : "bg-[#201b51] text-white hover:bg-[#120f33]"}`}
                  >
                    Probar 3 días gratis
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-[#201b51] py-24 sm:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
            <div>
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-white sm:text-5xl">
                Preguntas sobre tu tienda online
              </h2>
              <p className="mt-4 text-white/65">Todo lo que necesitas saber antes de empezar a vender por internet.</p>
              <ul className="mt-6 space-y-2 text-white/80">
                <li><Link href="/comparar/shopify-ecuador" className="underline underline-offset-4 hover:text-[#f29200]">Klibix o Shopify en Ecuador</Link></li>
                <li><Link href="/blog/pasarelas-de-pago-ecuador" className="underline underline-offset-4 hover:text-[#f29200]">Pasarelas de pago en Ecuador</Link></li>
              </ul>
            </div>
            <FaqList items={FAQ} tone="dark" />
          </div>
        </section>

        {/* CTA final */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="relative mx-auto grid max-w-7xl overflow-hidden rounded-[2.5rem] bg-[#f29200] lg:grid-cols-2">
            <div className="relative z-10 px-8 py-16 sm:px-14 sm:py-20">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
                Abre tu tienda hoy. Vende esta noche.
              </h2>
              <p className="mt-5 max-w-md text-lg font-medium text-[#201b51]/80">Crea tu tienda online en minutos. 3 días gratis, sin tarjeta.</p>
              <Link
                href={REGISTER_SHOP}
                className="mt-9 inline-flex items-center gap-2 rounded-xl bg-[#201b51] px-7 py-4 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#120f33]"
              >
                Crear mi tienda online →
              </Link>
              <p className="mt-6 text-sm text-[#201b51]/75">
                ¿Tienes un restaurante?{" "}
                <Link href="/menu-digital" className="font-bold underline underline-offset-4">
                  Mira el menú digital con pedidos
                </Link>
              </p>
            </div>
            <div className="relative min-h-[300px]">
              <Image src={`${IMG}/cliente-pago-celular.jpg`} alt="Cliente pagando su compra desde el celular" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#f29200] via-[#f29200]/20 to-transparent lg:via-transparent" />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
