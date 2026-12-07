import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, Check, CreditCard, Gift, LayoutDashboard, MessageCircle, Plus, Search, ShieldCheck, ShoppingBag, Store, TrendingUp, UtensilsCrossed } from "lucide-react";
import Reveal from "@/components/landing/reveal";
import { CountUp } from "@/components/landing/count-up";
import { PricingTabs, type PricingGroup } from "@/components/landing/pricing-tabs";
import {
  JsonLd,
  PrimaryCta,
  REGISTER_FOOD,
  REGISTER_JOB,
  REGISTER_SHOP,
  SITE_URL,
  SiteFooter,
  SiteHeader,
  display,
  faqJsonLd,
  type FaqItem,
} from "@/components/landing/site";

/*
 * Página de inicio pública de klibix.com (captación + SEO).
 * Estilo de referencia: Shopify / Hostinger — titulares cortos, una línea de apoyo, mucha imagen.
 * Keyword principal: "crear página web para mi negocio". Secundarias: tienda online, menú digital.
 * Precios: copia de DEFAULT_PLANS / DEFAULT_FOOD_PLANS (packages/shared/src/constants).
 */

const TITLE = "Crea la página web de tu negocio y tu tienda online | Klibix";
const DESCRIPTION =
  "Crea la página web o tienda online de tu negocio sin programar, con dominio propio, pagos en línea y SEO. ¿Tienes restaurante? Menú digital QR con pedidos por WhatsApp. Prueba 3 días gratis.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: [
    "crear página web para mi negocio",
    "creador de páginas web",
    "tienda online",
    "crear tienda online Ecuador",
    "menú digital para restaurantes",
    "menú digital QR",
    "pedidos por WhatsApp",
    "página web con dominio propio",
  ],
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Klibix",
    locale: "es_EC",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${SITE_URL}/images/landing/emprendedora-caja.jpg`, width: 1200, height: 800, alt: "Emprendedora vendiendo en línea con Klibix" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const IMG = "/images/landing";

/** Palabras que rotan en el titular. La primera se repite al final para que el bucle no salte. */
const ROTATING = ["página web", "tienda online", "menú digital"];

/** Pasarelas de pago integradas (logos oficiales en public/images/brand). */
const PAYMENT_LOGOS = [
  { name: "Payphone", src: "/images/brand/payphone.svg", w: 175, h: 24, cls: "h-5 sm:h-6" },
  { name: "PayPal", src: "/images/brand/paypal.svg", w: 124, h: 33, cls: "h-7 sm:h-8" },
];

const CHIPS = ["Pagos en línea", "Dominio propio", "SEO", "WhatsApp", "Cupones", "Stock", "Reservas", "Blog", "Leads", "Analítica", "App móvil", "Equipo"];

const STEPS = [
  { title: "Elige tu plantilla", line: "Diseños listos para tu tipo de negocio." },
  { title: "Sube tus productos", line: "Fotos, precios y variantes desde el panel." },
  { title: "Empieza a vender", line: "Publica con tu dominio y recibe pedidos." },
];

const PRICING: PricingGroup[] = [
  {
    id: "shop",
    label: "Tienda online",
    plans: [
      {
        name: "Pro",
        price: "29.99",
        tagline: "Para vender en línea y aparecer en Google.",
        features: ["3 sitios web", "Dominio personalizado", "SEO avanzado", "Formularios y leads ilimitados", "Integración con WhatsApp", "Google Analytics y Meta Pixel"],
        href: REGISTER_SHOP,
        highlight: true,
      },
      {
        name: "Business",
        price: "79.99",
        tagline: "Para empresas con varias marcas o equipos.",
        features: ["10 sitios web", "Dominio personalizado", "Roles avanzados para tu equipo", "API pública y webhooks", "Marca blanca", "Soporte prioritario"],
        href: REGISTER_SHOP,
      },
    ],
  },
  {
    id: "food",
    label: "Menú digital",
    plans: [
      {
        name: "Básico",
        price: "14.99",
        tagline: "Todo para empezar a recibir pedidos.",
        features: ["Menú digital ilimitado", "Código QR", "Pedidos por WhatsApp", "Delivery, retiro y mesa", "Panel de pedidos en vivo", "Hasta 2 usuarios"],
        href: REGISTER_FOOD,
      },
      {
        name: "Pro",
        price: "29.99",
        tagline: "Para restaurantes con más movimiento.",
        features: ["Todo lo de Básico", "Hasta 5 usuarios", "Reportes de ventas", "Notificaciones en la app móvil", "Soporte prioritario"],
        href: REGISTER_FOOD,
        highlight: true,
      },
    ],
  },
];

/** Tarjetas de "Elige cómo quieres vender". */
const PRODUCTS = [
  {
    tone: "light",
    icon: Store,
    name: "Klibix Shop",
    title: "Página web y tienda online",
    points: ["Catálogo con variantes y stock", "Carrito, cupones y pagos en línea", "Tu dominio propio y SEO"],
    cta: { href: REGISTER_SHOP, label: "Crear mi tienda" },
    more: "/tienda-online",
    screens: [
      { img: `${IMG}/plantillas/pagina-web-graduate.webp`, alt: "Plantilla de página web Graduate en el celular" },
      { img: `${IMG}/plantillas/tienda-online-urban-noir.webp`, alt: "Plantilla de tienda online Urban Noir en el celular" },
      { img: `${IMG}/plantillas/pagina-web-prestige.webp`, alt: "Plantilla de página web Prestige en el celular" },
    ],
    badge: { icon: Check, color: "bg-emerald-400 text-[#201b51]", title: "Pago aprobado", sub: "Pedido #1042 · $98.90" },
  },
  {
    tone: "dark",
    icon: UtensilsCrossed,
    name: "Klibix Food",
    title: "Menú digital con pedidos",
    points: ["Tu carta con fotos en un código QR", "Delivery, retiro o pedidos en mesa", "Cada pedido llega a tu WhatsApp"],
    cta: { href: REGISTER_FOOD, label: "Crear mi menú" },
    more: "/menu-digital",
    screens: [
      { img: `${IMG}/plantillas/menu-digital-urbano.webp`, alt: "Menú digital estilo Urbano en el celular" },
      { img: `${IMG}/plantillas/menu-digital-smash.webp`, alt: "Menú digital estilo Smash en el celular" },
      { img: `${IMG}/plantillas/menu-digital-bistro.webp`, alt: "Menú digital estilo Bistró en el celular" },
    ],
    badge: { icon: MessageCircle, color: "bg-[#25d366] text-white", title: "Nuevo pedido", sub: "Mesa 4 · $27.75" },
  },
] as const;

const FAQ: FaqItem[] = [
  {
    q: "¿Necesito saber programar?",
    a: "No. Eliges una plantilla y cambias textos, fotos y colores con un editor visual.",
  },
  {
    q: "¿Cuánto cuesta?",
    a: "Pruebas 3 días gratis, sin tarjeta. Después, el menú digital cuesta desde $14.99 al mes y la tienda online desde $29.99 al mes, en dólares.",
  },
  {
    q: "¿Puedo usar mi propio dominio?",
    a: "Sí. Conectas el que ya tienes o compras uno desde el panel. HTTPS incluido.",
  },
  {
    q: "¿Cómo cobro a mis clientes?",
    a: "Con tarjeta a través de Payphone o PayPal. En el menú digital también con efectivo, transferencia o Deuna.",
  },
  {
    q: "¿Puedo cancelar cuando quiera?",
    a: "Sí. Los planes son mensuales.",
  },
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#org`, name: "Klibix", url: SITE_URL, logo: `${SITE_URL}/images/brand/klibix-logo.png` },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: "Klibix", inLanguage: "es", publisher: { "@id": `${SITE_URL}/#org` } },
    {
      "@type": "SoftwareApplication",
      name: "Klibix",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: DESCRIPTION,
      offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: "14.99", highPrice: "79.99", offerCount: 4 },
      publisher: { "@id": `${SITE_URL}/#org` },
    },
    faqJsonLd(FAQ),
  ],
};

/** Número + título + una línea de cada paso de "Lista en minutos". */
function StepHead({ n, title, line, dark = false, accent = false }: { n: number; title: string; line: string; dark?: boolean; accent?: boolean }) {
  return (
    <div className="flex items-start gap-4">
      <span
        className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-display text-xl font-extrabold shadow-lg ${
          dark ? "bg-[#f29200] text-[#201b51]" : accent ? "bg-[#201b51] text-[#f29200]" : "bg-[#201b51] text-white"
        }`}
      >
        {n}
      </span>
      <div>
        <h3 className="font-display text-2xl font-bold leading-tight">{title}</h3>
        <p className={`mt-1 text-sm ${dark ? "text-white/65" : accent ? "text-[#201b51]/75" : "text-slate-600"}`}>{line}</p>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className={`${display.variable} bg-white text-slate-800`}>
      <JsonLd data={JSON_LD} />
      <SiteHeader transparent />

      <main className="overflow-x-clip">
        {/* Hero a pantalla completa */}
        <section className="relative isolate min-h-[700px] overflow-hidden bg-[#201b51] text-white lg:min-h-[780px]">
          <Image
            src={`${IMG}/emprendedora-caja.jpg`}
            alt="Emprendedora gestionando las ventas de su negocio"
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover object-[70%_center]"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#201b51] via-[#201b51]/85 to-[#201b51]/10" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-[#201b51]/80 to-transparent lg:hidden" />
          {/* Oscurece la parte superior para que el menú transparente se lea sobre la foto */}
          <div className="absolute inset-x-0 top-0 -z-10 h-36 bg-gradient-to-b from-[#201b51]/80 to-transparent" />

          <div className="relative mx-auto flex max-w-7xl flex-col justify-center px-4 pb-16 pt-32 sm:px-6 lg:min-h-[780px] lg:px-8 lg:pb-24 lg:pt-28">
            <h1 className="max-w-3xl font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
              <span className="sr-only">Crea la página web, tienda online o menú digital de tu negocio</span>
              <span aria-hidden>
                Crea tu
                <span className="block h-[1.05em] overflow-hidden text-[#f29200]">
                  <span className="word-rotate-3 flex flex-col">
                    {[...ROTATING, ROTATING[0]].map((w, i) => (
                      <span key={i} className="block h-[1.05em] whitespace-nowrap">
                        {w}
                      </span>
                    ))}
                  </span>
                </span>
                y vende en línea.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-white/80">Sin programar. Con tu dominio, pagos en línea y pedidos por WhatsApp.</p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <PrimaryCta href={REGISTER_SHOP}>Empieza gratis</PrimaryCta>
              <p className="text-sm text-white/75">
                Desde <span className="font-display text-2xl font-extrabold text-white">$14.99</span>/mes
              </p>
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/75">
              {["3 días gratis", "Sin tarjeta"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-[#f29200]" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>

            {/* Notificaciones: aparecen de una en una */}
            <div className="relative mt-12 h-[76px] w-full max-w-[340px] lg:absolute lg:bottom-24 lg:right-8 lg:mt-0" aria-hidden>
              <div className="notif-cycle absolute inset-x-0 bottom-0 overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl shadow-black/30">
                <div className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[#201b51]">
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Pago aprobado</p>
                    <p className="text-xs text-slate-500">Pedido #1042 · ahora</p>
                  </div>
                  <span className="font-display text-xl font-extrabold text-[#201b51]">$98.90</span>
                </div>
                <span className="notif-progress block h-1 bg-emerald-400" />
              </div>
              <div className="notif-cycle notif-delay-1 absolute inset-x-0 bottom-0 overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl shadow-black/30">
                <div className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">Nuevo pedido por WhatsApp</p>
                    <p className="text-xs text-slate-500">Mesa 4 · ahora</p>
                  </div>
                  <span className="font-display text-xl font-extrabold text-[#201b51]">$27.75</span>
                </div>
                <span className="notif-progress block h-1 bg-[#25d366]" />
              </div>
            </div>
          </div>
        </section>

        {/* Todo en un solo lugar (justo debajo del hero) */}
        <section id="funciones" className="scroll-mt-20 bg-[#f4f1ec] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
                Todo en un solo lugar
              </h2>
              <p className="max-w-sm text-lg text-slate-600">Vende, cobra y atiende pedidos desde un panel.</p>
            </div>

            <div className="mt-12 grid gap-5 lg:grid-cols-4 lg:grid-rows-[repeat(2,minmax(270px,auto))]">
              {/* Panel de ventas */}
              <Reveal className="lg:col-span-2 lg:row-span-2">
                <article className="relative flex h-full flex-col overflow-hidden rounded-[2rem] bg-[#201b51] p-7 text-white sm:p-9">
                  <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#f29200]/25 blur-3xl" />
                  <p className="relative flex items-center gap-2 text-sm font-semibold text-[#f29200]">
                    <LayoutDashboard className="h-4 w-4" aria-hidden /> Tu panel
                  </p>
                  <h3 className="relative mt-2 max-w-sm font-display text-3xl font-bold leading-tight">Controla tu negocio de un vistazo.</h3>

                  <div className="relative mt-7 rounded-2xl bg-white p-5 text-[#201b51] shadow-2xl" aria-hidden>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Ventas de hoy</p>
                        <p className="mt-1 font-display text-3xl font-extrabold">
                          <CountUp to={1248.5} prefix="$" decimals={2} />
                        </p>
                      </div>
                      <span className="badge-pulse flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-600">
                        <TrendingUp className="h-3.5 w-3.5" /> 18%
                      </span>
                    </div>
                    <div className="mt-4 flex h-16 items-end gap-1.5">
                      {[35, 55, 42, 68, 50, 82, 100].map((h, i) => (
                        <span
                          key={i}
                          className={`bar-rise flex-1 rounded-t-md ${i === 6 ? "bg-[#f29200]" : "bg-[#201b51]/15"}`}
                          style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }}
                        />
                      ))}
                    </div>
                    <ul className="mt-4 divide-y divide-slate-100 text-sm">
                      {[
                        { id: "#1042", via: "Tarjeta", total: "$98.90", s: "Pagado", c: "bg-emerald-50 text-emerald-700" },
                        { id: "#1041", via: "WhatsApp", total: "$27.75", s: "En cocina", c: "bg-amber-50 text-amber-700" },
                        { id: "#1040", via: "Retiro", total: "$15.00", s: "Listo", c: "bg-sky-50 text-sky-700" },
                      ].map((o) => (
                        <li key={o.id} className={`-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 ${o.id === "#1042" ? "order-flash" : ""}`}>
                          <span className="font-semibold">{o.id}</span>
                          <span className="text-slate-400">{o.via}</span>
                          <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${o.c}`}>{o.s}</span>
                          <span className="w-16 text-right font-semibold">{o.total}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <ul className="relative mt-auto flex flex-wrap gap-2 pt-7">
                    {CHIPS.map((c) => (
                      <li key={c} className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90 ring-1 ring-white/15">
                        {c}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>

              {/* Cobros */}
              <Reveal delay={100} className="lg:col-span-2">
                <article className="group relative h-full min-h-[300px] overflow-hidden rounded-[2rem]">
                  <Image
                    src={`${IMG}/cliente-pago-celular.jpg`}
                    alt="Cliente pagando su compra desde el celular"
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#120f33]/85 via-[#120f33]/40 to-transparent" />
                  <div className="relative flex h-full flex-col justify-between p-7 text-white sm:p-9">
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#f29200]">
                        <CreditCard className="h-4 w-4" aria-hidden /> Pagos en línea
                      </p>
                      <h3 className="mt-2 max-w-[16rem] font-display text-3xl font-bold leading-tight">Cobra con tarjeta, al instante.</h3>
                    </div>
                    <div className="mt-8 w-fit rounded-2xl bg-white px-5 py-4 shadow-xl">
                      <p className="text-xs font-semibold text-slate-500">Cobra en línea con</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-6 gap-y-3">
                      {PAYMENT_LOGOS.map((l) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={l.name} src={l.src} alt={l.name} width={l.w} height={l.h} className={`w-auto ${l.cls}`} />
                      ))}
                      {/* Mercado Pago: ícono oficial + nombre (su logo horizontal no está publicado para descarga) */}
                      <span className="flex items-center gap-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/brand/mercadopago-icon.svg" alt="" width={32} height={32} className="h-7 w-7" />
                        <span className="text-sm font-extrabold leading-none tracking-tight text-[#0a0080]">Mercado Pago</span>
                      </span>
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>

              {/* Google */}
              <Reveal delay={150}>
                <article className="flex h-full flex-col rounded-[2rem] bg-white p-7 shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl">
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#b36b00]">
                    <Search className="h-4 w-4" aria-hidden /> SEO
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-bold leading-tight text-[#201b51]">Aparece en Google.</h3>
                  <div className="mt-auto pt-6" aria-hidden>
                    <div className="flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-2 text-xs text-slate-600">
                      <Search className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        <span className="seo-type">tienda de ropa en quito</span>
                        <span className="seo-caret" />
                      </span>
                    </div>
                    <div className="seo-result mt-3 rounded-xl border border-slate-200 p-3">
                      <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="seo-badge flex h-4 w-4 items-center justify-center rounded-full bg-[#201b51] text-[8px] font-bold text-white">1</span>
                        tunegocio.com
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#1a0dab]">Tu Negocio | Tienda online</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500">Envíos a todo el país. Paga con tarjeta…</p>
                    </div>
                  </div>
                </article>
              </Reveal>

              {/* WhatsApp */}
              <Reveal delay={200}>
                <article className="flex h-full flex-col overflow-hidden rounded-[2rem] bg-[#efeae2] shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-xl">
                  <div className="bg-[#075e54] px-7 pb-5 pt-7 text-white">
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#25d366]">
                      <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-bold leading-tight">Pedidos directo a tu chat.</h3>
                  </div>
                  <div className="mt-auto space-y-2 p-5 text-[13px]" aria-hidden>
                    <div className="wa-in w-fit max-w-[90%] rounded-xl rounded-tl-sm bg-white px-3 py-2 text-slate-700 shadow-sm">
                      Pedido #1041 · Mesa 4
                      <br />
                      1x Hamburguesa doble, 1x Limonada
                    </div>
                    {/* Mismo espacio para "escribiendo…" y la respuesta: el chat no salta */}
                    <div className="relative flex min-h-[36px] justify-end">
                      <div className="wa-typing absolute right-0 top-0 flex gap-1 rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2.5 text-slate-500 shadow-sm">
                        <span className="wa-dot">•</span>
                        <span className="wa-dot">•</span>
                        <span className="wa-dot">•</span>
                      </div>
                      <div className="wa-out w-fit rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 text-slate-700 shadow-sm">
                        ¡Recibido! Sale en 15 min <span className="wa-ticks text-[11px]">✓✓</span>
                      </div>
                    </div>
                  </div>
                </article>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Dos productos */}
        <section id="soluciones" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">Elige cómo quieres vender</h2>
              <p className="max-w-sm text-lg text-slate-600">Dos productos, un solo panel. Empieza con uno y suma el otro cuando quieras.</p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              {PRODUCTS.map((p, i) => {
                const dark = p.tone === "dark";
                return (
                  <Reveal key={p.name} delay={i * 120} className="h-full">
                    <article
                      className={`group relative flex h-full flex-col overflow-hidden rounded-[2.5rem] p-8 sm:p-10 ${
                        dark ? "bg-[#201b51] text-white" : "bg-[#f4f1ec] text-[#201b51]"
                      }`}
                    >
                      <div
                        className={`pointer-events-none absolute -bottom-40 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full blur-3xl ${
                          dark ? "bg-[#f29200]/30" : "bg-[#b5aacf]/50"
                        }`}
                      />

                      <span
                        className={`relative inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                          dark ? "bg-white/10 text-white ring-1 ring-white/15" : "bg-[#201b51] text-white"
                        }`}
                      >
                        <p.icon className="h-4 w-4 text-[#f29200]" aria-hidden />
                        {p.name}
                      </span>
                      <h3 className="relative mt-5 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{p.title}</h3>
                      <ul className="relative mt-5 space-y-2.5">
                        {p.points.map((pt) => (
                          <li key={pt} className={`flex items-center gap-2.5 ${dark ? "text-white/80" : "text-slate-700"}`}>
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#f29200] text-[#201b51]">
                              <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                            </span>
                            {pt}
                          </li>
                        ))}
                      </ul>
                      <div className="relative mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                        <Link
                          href={p.cta.href}
                          className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 font-semibold transition hover:-translate-y-0.5 ${
                            dark ? "bg-[#f29200] text-[#201b51] hover:bg-[#f7a41a]" : "bg-[#201b51] text-white hover:bg-[#120f33]"
                          }`}
                        >
                          {p.cta.label} <ArrowRight className="h-4 w-4" aria-hidden />
                        </Link>
                        <Link href={p.more} className={`font-semibold underline-offset-4 hover:underline ${dark ? "text-white" : "text-[#201b51]"}`}>
                          Ver más
                        </Link>
                      </div>

                      {/* Abanico de celulares con plantillas reales: se abre al pasar el mouse */}
                      <div className="relative mt-12 h-[300px] sm:h-[360px]">
                        {p.screens.map((sc, k) => (
                          <div
                            key={sc.img}
                            className={`absolute top-6 w-[40%] max-w-[210px] transition duration-500 ease-out ${
                              k === 0
                                ? "left-[3%] -rotate-[8deg] group-hover:-translate-x-3 group-hover:-rotate-[13deg]"
                                : k === 1
                                  ? "left-1/2 top-0 z-10 -translate-x-1/2 group-hover:-translate-y-4"
                                  : "right-[3%] rotate-[8deg] group-hover:translate-x-3 group-hover:rotate-[13deg]"
                            }`}
                          >
                            <div className="relative overflow-hidden rounded-[1.9rem] border-[7px] border-[#0d0a26] bg-[#0d0a26] shadow-[0_30px_60px_-15px_rgba(18,15,51,0.55)]">
                              <span className="absolute left-1/2 top-1.5 z-10 h-[14px] w-[34%] -translate-x-1/2 rounded-full bg-[#0d0a26]" aria-hidden />
                              <div className="relative aspect-[390/844] overflow-hidden rounded-[1.4rem] bg-white">
                                <Image src={sc.img} alt={sc.alt} fill sizes="210px" className="object-cover object-top" />
                              </div>
                            </div>
                          </div>
                        ))}

                        {/* Aviso flotante */}
                        <div className="absolute right-0 top-0 z-20 sm:right-4">
                          <div className="anim-float flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-slate-900 shadow-2xl ring-1 ring-black/5">
                            <span className={`flex h-8 w-8 items-center justify-center rounded-full ${p.badge.color}`}>
                              <p.badge.icon className="h-4 w-4" strokeWidth={2.5} />
                            </span>
                            <div>
                              <p className="text-xs font-bold">{p.badge.title}</p>
                              <p className="text-[11px] text-slate-500">{p.badge.sub}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Lista en minutos: 3 pasos con mini pantallas */}
        <section className="relative overflow-hidden py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
                Lista en <span className="relative inline-block">minutos<svg viewBox="0 0 300 20" className="absolute -bottom-2 left-0 h-3 w-full text-[#f29200]" preserveAspectRatio="none" aria-hidden><path d="M3 14 C 60 3, 120 3, 180 9 S 270 16, 297 6" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg></span>
              </h2>
              <p className="max-w-sm text-lg text-slate-600">Tres pasos y tu negocio ya está en línea. Sin programar.</p>
            </div>

            <ol className="relative mt-14 grid gap-6 lg:grid-cols-3">
              {/* Línea de recorrido entre pasos */}
              <div className="pointer-events-none absolute left-[16%] right-[16%] top-11 hidden border-t-2 border-dashed border-[#201b51]/20 lg:block" aria-hidden />

              {/* Paso 1: plantilla */}
              <li className="relative">
                <Reveal className="h-full">
                  <div className="flex h-full flex-col rounded-[2rem] bg-[#f4f1ec] p-7">
                    <StepHead n={1} title={STEPS[0].title} line={STEPS[0].line} />
                    <div className="mt-8 grid grid-cols-3 items-end gap-3" aria-hidden>
                      {["pagina-web-graduate", "tienda-online-urban-noir", "menu-digital-smash"].map((t, k) => (
                        <div
                          key={t}
                          className={`relative overflow-hidden rounded-xl bg-white shadow-md transition ${k === 1 ? "select-pulse -translate-y-2 ring-[3px] ring-[#f29200]" : "opacity-70"}`}
                        >
                          <div className="relative aspect-[3/4]">
                            <Image src={`${IMG}/plantillas/${t}.webp`} alt="" fill sizes="120px" className="object-cover object-top" />
                          </div>
                          {k === 1 ? (
                            <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#f29200] text-[#201b51] shadow">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    <p className="mt-4 text-center text-xs font-semibold text-slate-500" aria-hidden>
                      Plantilla <span className="text-[#201b51]">Urban Noir</span> seleccionada
                    </p>
                  </div>
                </Reveal>
              </li>

              {/* Paso 2: productos */}
              <li className="relative">
                <Reveal delay={120} className="h-full">
                  <div className="flex h-full flex-col rounded-[2rem] bg-[#201b51] p-7 text-white">
                    <StepHead n={2} title={STEPS[1].title} line={STEPS[1].line} dark />
                    <div className="mt-8 rounded-2xl bg-white p-4 text-[#201b51] shadow-2xl" aria-hidden>
                      <div className="flex gap-3">
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                          <Image src={`${IMG}/hamburguesa-menu-digital.jpg`} alt="" fill sizes="80px" className="object-cover" />
                          <span className="upload-done absolute inset-0 flex items-center justify-center bg-[#201b51]/55">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-400 text-[#201b51]">
                              <Check className="h-4 w-4" strokeWidth={3} />
                            </span>
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold">Hamburguesa doble</div>
                          <div className="flex gap-2">
                            <div className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold">$8.50</div>
                            <div className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-400">Stock 24</div>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <span className="upload-bar block h-full rounded-full bg-[#f29200]" />
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                          <span className="relative inline-flex h-4 w-7 items-center rounded-full bg-emerald-400">
                            <span className="absolute right-0.5 h-3 w-3 rounded-full bg-white" />
                          </span>
                          Visible en tu tienda
                        </span>
                        <span className="rounded-lg bg-[#201b51] px-3 py-1.5 text-xs font-bold text-white">Guardar</span>
                      </div>
                    </div>
                  </div>
                </Reveal>
              </li>

              {/* Paso 3: vender */}
              <li className="relative">
                <Reveal delay={240} className="h-full">
                  <div className="flex h-full flex-col rounded-[2rem] bg-[#f29200] p-7 text-[#201b51]">
                    <StepHead n={3} title={STEPS[2].title} line={STEPS[2].line} accent />
                    <div className="relative mt-8 flex-1" aria-hidden>
                      <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold shadow-lg">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                        </span>
                        tunegocio.com
                        <span className="ml-auto rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">En línea</span>
                      </div>
                      <div className="sale-pop mt-4 rounded-2xl bg-[#201b51] p-4 text-white shadow-2xl">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f29200] text-[#201b51]">
                            <ShoppingBag className="h-5 w-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold">¡Primera venta!</p>
                            <p className="text-xs text-white/60">Pedido #0001 · Tarjeta</p>
                          </div>
                          <span className="font-display text-xl font-extrabold text-[#f29200]">$39.90</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Reveal>
              </li>
            </ol>

            <div className="mt-12 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <PrimaryCta href={REGISTER_SHOP}>Empieza gratis</PrimaryCta>
              <p className="text-sm text-slate-500">3 días gratis · Sin tarjeta</p>
            </div>
          </div>
        </section>

        {/* Precios */}
        <section id="precios" className="relative scroll-mt-20 overflow-hidden bg-[#201b51] py-20 text-white sm:py-28">
          <div className="pointer-events-none absolute -left-40 top-20 h-[460px] w-[460px] rounded-full bg-[#f29200]/15 blur-3xl" />
          <div className="pointer-events-none absolute -right-40 bottom-0 h-[460px] w-[460px] rounded-full bg-[#715ba4]/30 blur-3xl" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight sm:text-6xl">Precios simples</h2>
              <p className="mt-4 text-lg text-white/70">Un pago mensual en dólares. Sin comisión por venta.</p>
            </div>
            <div className="mt-10">
              <PricingTabs groups={PRICING} />
            </div>
            <ul className="mx-auto mt-12 grid max-w-4xl gap-4 text-sm text-white/80 sm:grid-cols-3">
              {[
                { icon: Gift, t: "3 días gratis", d: "Pruébalo todo sin pagar" },
                { icon: CreditCard, t: "Sin tarjeta", d: "No pedimos datos de pago" },
                { icon: ShieldCheck, t: "HTTPS incluido", d: "Tu sitio siempre seguro" },
              ].map((b) => (
                <li key={b.t} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10">
                  <b.icon className="h-5 w-5 shrink-0 text-[#f29200]" aria-hidden />
                  <span>
                    <span className="block font-semibold text-white">{b.t}</span>
                    <span className="text-xs text-white/60">{b.d}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="preguntas" className="scroll-mt-20 bg-[#f4f1ec] py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.5fr] lg:px-8">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">Preguntas frecuentes</h2>
              <p className="mt-4 text-lg text-slate-600">Lo que más nos preguntan antes de empezar.</p>
              <div className="mt-8 hidden rounded-[2rem] bg-[#201b51] p-7 text-white lg:block">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f29200] text-[#201b51]">
                  <MessageCircle className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-4 font-display text-2xl font-bold leading-tight">¿Todavía con dudas?</p>
                <p className="mt-1 text-sm text-white/65">Pruébalo 3 días gratis y descubre si Klibix es para ti.</p>
                <Link href={REGISTER_SHOP} className="mt-5 inline-flex items-center gap-2 font-semibold text-[#f29200] hover:underline">
                  Crear cuenta gratis <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
            <div className="space-y-3">
              {FAQ.map((f) => (
                <details key={f.q} className="group rounded-2xl bg-white px-6 shadow-sm ring-1 ring-black/5 transition open:shadow-lg">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left font-semibold text-[#201b51] [&::-webkit-details-marker]:hidden">
                    <h3 className="text-lg">{f.q}</h3>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f4f1ec] text-[#201b51] transition duration-300 group-open:rotate-45 group-open:bg-[#f29200]">
                      <Plus className="h-4 w-4" aria-hidden />
                    </span>
                  </summary>
                  <p className="pb-6 pr-12 leading-relaxed text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="px-4 py-20 sm:px-6 lg:px-8">
          <div className="relative mx-auto grid max-w-7xl items-center overflow-hidden rounded-[2.5rem] bg-[#201b51] lg:grid-cols-[1.1fr_1fr]">
            <div className="pointer-events-none absolute -bottom-40 -left-20 h-[420px] w-[420px] rounded-full bg-[#f29200]/30 blur-3xl" />
            <div className="pointer-events-none absolute -right-20 -top-32 h-[380px] w-[380px] rounded-full bg-[#715ba4]/40 blur-3xl" />
            <div className="relative px-8 py-16 sm:px-14 sm:py-20">
              <h2 className="font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-white sm:text-6xl xl:text-7xl">
                Tu negocio,
                <span className="block">en línea.</span>
                <span className="block text-[#f29200]">Hoy.</span>
              </h2>
              <p className="mt-5 max-w-md text-lg text-white/70">Crea tu tienda online o tu menú digital en minutos.</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <PrimaryCta href={REGISTER_SHOP}>Crear mi tienda</PrimaryCta>
                <Link
                  href={REGISTER_FOOD}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/10"
                >
                  <UtensilsCrossed className="h-4 w-4" aria-hidden /> Crear mi menú digital
                </Link>
                <Link
                  href={REGISTER_JOB}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/10"
                >
                  <Briefcase className="h-4 w-4" aria-hidden /> Ofrecer mis servicios
                </Link>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/65">
                {["3 días gratis", "Sin tarjeta", "Desde $14.99/mes"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-[#f29200]" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            {/* Celulares con plantillas reales */}
            <div className="relative hidden h-full min-h-[460px] lg:block" aria-hidden>
              <div className="absolute bottom-[-80px] left-[8%] w-[46%] -rotate-[8deg]">
                <div className="overflow-hidden rounded-[2rem] border-[7px] border-[#0d0a26] bg-[#0d0a26] shadow-2xl">
                  <div className="relative aspect-[390/844] overflow-hidden rounded-[1.5rem]">
                    <Image src={`${IMG}/plantillas/menu-digital-smash.webp`} alt="" fill sizes="260px" className="object-cover object-top" />
                  </div>
                </div>
              </div>
              <div className="absolute bottom-[-40px] right-[6%] w-[46%] rotate-[6deg]">
                <div className="overflow-hidden rounded-[2rem] border-[7px] border-[#0d0a26] bg-[#0d0a26] shadow-2xl">
                  <div className="relative aspect-[390/844] overflow-hidden rounded-[1.5rem]">
                    <Image src={`${IMG}/plantillas/tienda-online-urban-noir.webp`} alt="" fill sizes="260px" className="object-cover object-top" />
                  </div>
                </div>
              </div>
              <div className="absolute left-1/2 top-16 z-10 -translate-x-1/2">
                <div className="anim-float flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-slate-900 shadow-2xl">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-400 text-[#201b51]">
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </span>
                  <div>
                    <p className="text-sm font-bold">Tu tienda está en línea</p>
                    <p className="text-xs text-slate-500">tunegocio.com</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
