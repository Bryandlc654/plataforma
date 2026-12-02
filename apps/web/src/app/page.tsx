import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, MessageCircle, ShoppingBag, Store, UtensilsCrossed } from "lucide-react";
import Reveal from "@/components/landing/reveal";
import {
  FaqList,
  JsonLd,
  PrimaryCta,
  REGISTER_FOOD,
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

const STEPS = ["Elige una plantilla", "Sube tus productos", "Empieza a vender"];

const PLANS = [
  { product: "Food", name: "Básico", price: "14.99", points: ["Menú digital QR", "Pedidos por WhatsApp", "Panel en vivo"], href: REGISTER_FOOD },
  { product: "Food", name: "Pro", price: "29.99", points: ["Todo lo de Básico", "Hasta 5 usuarios", "Reportes de ventas"], href: REGISTER_FOOD },
  { product: "Shop", name: "Pro", price: "29.99", points: ["Tienda y 3 sitios web", "Dominio propio y SEO", "Pagos en línea"], href: REGISTER_SHOP, highlight: true },
  { product: "Shop", name: "Business", price: "79.99", points: ["10 sitios web", "Roles y API", "Marca blanca"], href: REGISTER_SHOP },
];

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

        {/* Pasarelas de pago */}
        <section className="border-b border-slate-100 py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-5 px-4 sm:flex-row sm:gap-12 sm:px-6 lg:px-8">
            <p className="text-sm font-medium text-slate-500">Cobra en línea con</p>
            <ul className="flex items-center gap-10 sm:gap-14">
              {PAYMENT_LOGOS.map((l) => (
                <li key={l.name}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.src} alt={l.name} width={l.w} height={l.h} className={`w-auto ${l.cls}`} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Dos productos */}
        <section id="soluciones" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
              Elige cómo quieres vender
            </h2>
            <div className="mt-12 grid gap-5 lg:grid-cols-2">
              {[
                {
                  icon: Store,
                  name: "Klibix Shop",
                  title: "Página web y tienda online",
                  line: "Catálogo, carrito y pagos en línea con tu dominio.",
                  img: `${IMG}/tienda-ropa.jpg`,
                  alt: "Tienda de ropa que vende en línea con su tienda online",
                  href: "/tienda-online",
                },
                {
                  icon: UtensilsCrossed,
                  name: "Klibix Food",
                  title: "Menú digital con pedidos",
                  line: "Tu carta en un QR. Los pedidos llegan a tu WhatsApp.",
                  img: `${IMG}/hamburguesa-menu-digital.jpg`,
                  alt: "Hamburguesa en el menú digital de un restaurante",
                  href: "/menu-digital",
                },
              ].map((p, i) => (
                <Reveal key={p.name} delay={i * 120}>
                  <Link href={p.href} className="group relative block h-[440px] overflow-hidden rounded-[2rem] sm:h-[520px]">
                    <Image src={p.img} alt={p.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#120f33] via-[#120f33]/40 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-8 text-white sm:p-10">
                      <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold backdrop-blur">
                        <p.icon className="h-4 w-4 text-[#f29200]" aria-hidden />
                        {p.name}
                      </span>
                      <h3 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl">{p.title}</h3>
                      <p className="mt-2 text-white/75">{p.line}</p>
                      <span className="mt-6 inline-flex items-center gap-2 font-semibold text-[#f29200]">
                        Conocer más <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Bento: todo en un lugar */}
        <section id="funciones" className="scroll-mt-20 bg-[#f4f1ec] py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
              Todo en un solo lugar
            </h2>
            <div className="mt-12 grid auto-rows-[minmax(240px,auto)] gap-5 md:grid-cols-3">
              {/* Chips */}
              <div className="flex flex-col justify-between rounded-[2rem] bg-[#201b51] p-8 text-white md:col-span-2">
                <p className="max-w-md font-display text-2xl font-bold sm:text-3xl">Controla tu negocio desde un panel.</p>
                <ul className="mt-8 flex flex-wrap gap-2.5">
                  {CHIPS.map((c, i) => (
                    <li
                      key={c}
                      className={`rounded-full px-4 py-2 text-sm font-semibold ${i % 4 === 0 ? "bg-[#f29200] text-[#201b51]" : "bg-white/10 text-white ring-1 ring-white/15"}`}
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Foto pago */}
              <div className="relative overflow-hidden rounded-[2rem]">
                <Image src={`${IMG}/cliente-pago-celular.jpg`} alt="Cliente pagando desde el celular" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <p className="absolute bottom-6 left-6 right-6 font-display text-2xl font-bold text-white">Cobra con tarjeta, al instante.</p>
              </div>

              {/* Google */}
              <div className="rounded-[2rem] bg-white p-8">
                <p className="font-display text-2xl font-bold text-[#201b51]">Aparece en Google.</p>
                <div className="mt-6 rounded-2xl border border-slate-200 p-4" aria-hidden>
                  <p className="text-xs text-slate-500">tunegocio.com</p>
                  <p className="mt-0.5 font-semibold text-[#1a0dab]">Tu Negocio | Tienda online</p>
                  <p className="mt-1 text-xs text-slate-600">Compra en línea con envío a domicilio…</p>
                </div>
              </div>

              {/* WhatsApp */}
              <div className="rounded-[2rem] bg-[#25d366] p-8 text-[#0b3d20]">
                <p className="font-display text-2xl font-bold">Pedidos directo a WhatsApp.</p>
                <div className="mt-6 rounded-2xl rounded-tl-sm bg-white p-4 text-sm text-slate-700 shadow-lg" aria-hidden>
                  1x Hamburguesa doble, 1x Limonada
                  <p className="mt-1 text-right text-xs font-semibold text-slate-400">Total $11.75 ✓✓</p>
                </div>
              </div>

              {/* Celular */}
              <div className="relative overflow-hidden rounded-[2rem] bg-[#f29200] p-8 text-[#201b51]">
                <p className="font-display text-2xl font-bold">Y desde tu celular.</p>
                <ShoppingBag className="absolute -bottom-6 -right-6 h-40 w-40 text-[#201b51]/15" aria-hidden />
              </div>
            </div>
          </div>
        </section>

        {/* Pasos con fotos */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-hidden>
              {["moda-producto", "pizza-pedido-online", "producto-audifonos", "cafe-cafeteria"].map((f, i) => (
                <div key={f} className={`relative aspect-[3/4] overflow-hidden rounded-[1.75rem] ${i % 2 ? "md:mt-12" : ""}`}>
                  <Image src={`${IMG}/${f}.jpg`} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
                </div>
              ))}
            </div>
            <div className="mt-16 grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">Lista en minutos</h2>
              <ol className="grid gap-6 sm:grid-cols-3">
                {STEPS.map((s, i) => (
                  <li key={s} className="border-t-2 border-[#201b51] pt-4">
                    <span className="font-display text-sm font-bold text-[#b36b00]">0{i + 1}</span>
                    <p className="mt-1 font-display text-xl font-bold text-[#201b51]">{s}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-12">
              <PrimaryCta href={REGISTER_SHOP}>Empieza gratis</PrimaryCta>
            </div>
          </div>
        </section>

        {/* Precios */}
        <section id="precios" className="scroll-mt-20 bg-[#201b51] py-20 text-white sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight sm:text-6xl">Precios simples</h2>
              <p className="text-white/70">3 días gratis · Sin tarjeta · En dólares</p>
            </div>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PLANS.map((p) => (
                <div
                  key={`${p.product}-${p.name}`}
                  className={`relative flex flex-col rounded-[1.75rem] p-7 ${p.highlight ? "bg-[#f29200] text-[#201b51]" : "bg-white text-[#201b51]"}`}
                >
                  {p.highlight ? (
                    <span className="absolute -top-3 right-6 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#201b51] shadow">Más elegido</span>
                  ) : null}
                  <p className="text-sm font-semibold opacity-70">Klibix {p.product}</p>
                  <p className="font-display text-2xl font-bold">{p.name}</p>
                  <p className="mt-5 font-display">
                    <span className="text-5xl font-extrabold">${p.price}</span>
                    <span className="opacity-60">/mes</span>
                  </p>
                  <ul className="mt-6 space-y-2 text-sm">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex gap-2">
                        <Check className="h-4 w-4 shrink-0" aria-hidden />
                        {pt}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={p.href}
                    className={`mt-8 rounded-xl px-4 py-3 text-center text-sm font-semibold transition ${p.highlight ? "bg-[#201b51] text-white hover:bg-[#120f33]" : "bg-[#201b51]/5 hover:bg-[#201b51]/10"}`}
                  >
                    Probar gratis
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="preguntas" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.5fr] lg:px-8">
            <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">Preguntas frecuentes</h2>
            <FaqList items={FAQ} />
          </div>
        </section>

        {/* CTA final */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-[#f29200] px-6 py-20 text-center sm:py-28">
            <h2 className="mx-auto max-w-3xl font-display text-5xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-7xl">Tu negocio, en línea. Hoy.</h2>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href={REGISTER_SHOP}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#201b51] px-7 py-4 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#120f33]"
              >
                Crear mi tienda <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href={REGISTER_FOOD}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/60 px-7 py-4 font-semibold text-[#201b51] transition hover:bg-white"
              >
                Crear mi menú digital
              </Link>
            </div>
            <p className="mt-6 text-sm font-medium text-[#201b51]/70">3 días gratis. Sin tarjeta.</p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
