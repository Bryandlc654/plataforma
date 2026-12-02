import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Bell, Bike, Check, ChefHat, MessageCircle, Palette, QrCode, ShoppingBag, Store, UtensilsCrossed, X } from "lucide-react";
import Reveal from "@/components/landing/reveal";
import {
  FaqList,
  JsonLd,
  PrimaryCta,
  REGISTER_FOOD,
  SITE_URL,
  SiteFooter,
  SiteHeader,
  SpinningBadge,
  display,
  faqJsonLd,
  type FaqItem,
} from "@/components/landing/site";

/*
 * Landing SEO de Klibix Food.
 * Keyword principal: "menú digital para restaurantes".
 * Secundarias: "menú digital QR", "carta digital", "pedidos por WhatsApp", "menú digital con pedidos".
 * Precios: copia de DEFAULT_FOOD_PLANS (packages/shared/src/constants).
 */

const URL = `${SITE_URL}/menu-digital`;
const TITLE = "Menú digital para restaurantes con QR y pedidos por WhatsApp | Klibix Food";
const DESCRIPTION =
  "Crea el menú digital de tu restaurante con fotos, extras y combos. Tus clientes piden desde un código QR o un enlace y el pedido te llega a WhatsApp. Sin comisión por pedido. Prueba 3 días gratis.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords: ["menú digital para restaurantes", "menú digital QR", "carta digital", "pedidos por WhatsApp", "menú digital con pedidos", "menú digital Ecuador"],
  alternates: { canonical: URL },
  openGraph: {
    type: "website",
    url: URL,
    siteName: "Klibix",
    locale: "es_EC",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${SITE_URL}/images/landing/hamburguesa-menu-digital.jpg`, width: 1200, height: 800, alt: "Menú digital con pedidos para restaurantes" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const IMG = "/images/landing";

const MENU_ITEMS = [
  { name: "Hamburguesa doble", desc: "Queso cheddar, tocino y salsa de la casa", price: "8.50", img: `${IMG}/hamburguesa-menu-digital.jpg` },
  { name: "Pizza a la leña", desc: "Masa madre, mozzarella y albahaca", price: "12.00", img: `${IMG}/pizza-pedido-online.jpg` },
  { name: "Bowl de pollo", desc: "Quinoa, aguacate y vegetales frescos", price: "7.25", img: `${IMG}/bowl-saludable-delivery.jpg` },
  { name: "Capuchino", desc: "Café de altura con leche espumada", price: "2.50", img: `${IMG}/cafe-cafeteria.jpg` },
];

const CUISINES = ["Hamburguesas", "Pizzas", "Cafés", "Almuerzos", "Sushi", "Postres", "Parrilla", "Jugos", "Food trucks", "Comida saludable", "Panaderías", "Marisquerías"];

const STEPS = [
  { title: "Escanea", text: "Tu cliente abre el menú desde el QR de la mesa, tu Instagram o un enlace por WhatsApp. Sin descargar apps." },
  { title: "Elige", text: "Ve fotos, precios y descripciones. Agrega extras, arma combos y deja notas para la cocina." },
  { title: "Pide", text: "Escoge delivery, retiro o mesa. El pedido te llega por WhatsApp con el total ya calculado." },
  { title: "Cocina", text: "Lo sigues en el panel en vivo: nuevo, en preparación, listo. Sin papelitos ni pedidos perdidos." },
];

const CATEGORIES = [
  { label: "Hamburgueserías", img: `${IMG}/hamburguesa-papas.jpg` },
  { label: "Pizzerías", img: `${IMG}/pizza-pedido-online.jpg` },
  { label: "Cafeterías", img: `${IMG}/cafe-cafeteria.jpg` },
  { label: "Restaurantes y parrillas", img: `${IMG}/carne-papas-restaurante.jpg` },
  { label: "Comida saludable", img: `${IMG}/ensalada-carta-digital.jpg` },
];

const COMPARE = [
  { label: "Comisión por cada pedido", apps: "Normalmente sí", us: "No. Pagas una mensualidad fija" },
  { label: "Datos y contacto de tus clientes", apps: "Se quedan en la app", us: "Te llegan a ti, por WhatsApp" },
  { label: "Tu marca", apps: "Junto a tu competencia", us: "Solo tu restaurante" },
  { label: "Pedidos en mesa con QR", apps: "No", us: "Sí" },
  { label: "Cambiar precios o agotar un plato", apps: "Depende de la app", us: "Al instante, desde tu celular" },
];

const PLANS = [
  {
    name: "Food Básico",
    price: "14.99",
    tagline: "Todo para empezar a recibir pedidos en línea.",
    features: ["Menú digital ilimitado", "Pedidos por WhatsApp", "Delivery, retiro y mesa", "Código QR", "Panel de pedidos en vivo"],
  },
  {
    name: "Food Pro",
    price: "29.99",
    tagline: "Para restaurantes con más movimiento y equipo.",
    features: ["Todo lo de Básico", "Hasta 5 usuarios", "Reportes de ventas", "Notificaciones en la app móvil", "Soporte prioritario"],
    highlight: true,
  },
];

const FAQ: FaqItem[] = [
  {
    q: "¿Qué es un menú digital para restaurantes?",
    a: "Es tu carta en línea: una página con tus platos, fotos y precios que el cliente abre desde un código QR o un enlace. Con Klibix Food, además de ver el menú, el cliente puede hacer su pedido y te llega a WhatsApp.",
  },
  {
    q: "¿Mis clientes tienen que descargar una aplicación?",
    a: "No. El menú se abre en el navegador del celular al escanear el QR o tocar el enlace. Funciona en cualquier teléfono.",
  },
  {
    q: "¿Cobran comisión por pedido?",
    a: "No. Pagas una mensualidad fija desde $14.99 y recibes todos los pedidos que quieras, sin comisión por venta.",
  },
  {
    q: "¿Cómo recibo los pedidos?",
    a: "Cada pedido llega a tu WhatsApp con el detalle de platos, extras, total y datos de entrega o número de mesa. También aparece en el panel de pedidos en vivo, donde cambias su estado.",
  },
  {
    q: "¿Qué formas de pago puedo aceptar?",
    a: "Tú eliges: efectivo, transferencia, tarjeta, Deuna o Payphone.",
  },
  {
    q: "¿Puedo usar el mismo menú para delivery, retiro y mesa?",
    a: "Sí. El cliente escoge cómo quiere su pedido. Puedes activar solo las modalidades que ofreces y configurar tu horario, costo de envío y pedido mínimo.",
  },
  {
    q: "¿Puedo cambiar precios o marcar un plato como agotado?",
    a: "Sí, en cualquier momento desde el panel o la app móvil. Los cambios se ven al instante en tu menú.",
  },
];

/** Código QR decorativo (patrón determinista, no es un QR leíble). */
function FakeQr() {
  const n = 21;
  const cells: boolean[] = [];
  let seed = 7;
  for (let i = 0; i < n * n; i++) {
    seed = (seed * 9301 + 49297) % 233280;
    cells.push(seed / 233280 > 0.52);
  }
  const finder = (x: number, y: number) => {
    const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
    const ring = (ox: number, oy: number) => {
      const dx = x - ox, dy = y - oy;
      return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
    };
    for (const [ox, oy] of [[0, 0], [n - 7, 0], [0, n - 7]] as const) if (inBox(ox, oy)) return ring(ox, oy) ? 1 : 0;
    return -1;
  };
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="h-full w-full" aria-hidden shapeRendering="crispEdges">
      {cells.map((on, i) => {
        const x = i % n, y = Math.floor(i / n);
        const f = finder(x, y);
        const fill = f === -1 ? on : f === 1;
        return fill ? <rect key={i} x={x} y={y} width={1} height={1} fill="#201b51" /> : null;
      })}
    </svg>
  );
}

/** Celular con un menú real, rodeado de fotos tipo "sticker" y la notificación del pedido. */
function HeroPhone() {
  return (
    <div className="relative mx-auto h-[600px] w-full max-w-[520px]" aria-hidden>
      {/* Mancha de color */}
      <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f29200]" />
      <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#201b51]/15" />

      {/* Stickers de fotos */}
      <div className="absolute -left-2 top-6 z-0 sm:left-0">
        <div className="anim-float-slow">
          <div className="-rotate-12 rounded-2xl bg-white p-2 pb-6 shadow-xl">
            <div className="relative h-28 w-28 overflow-hidden rounded-xl sm:h-32 sm:w-32">
              <Image src={`${IMG}/pizza-pedido-online.jpg`} alt="" fill sizes="128px" className="object-cover" priority />
            </div>
            <p className="mt-1.5 text-center font-display text-sm font-bold text-[#201b51]">Pizzas</p>
          </div>
        </div>
      </div>
      <div className="absolute -right-2 bottom-16 z-0 sm:right-0">
        <div className="anim-float">
          <div className="rotate-[10deg] rounded-2xl bg-white p-2 pb-6 shadow-xl">
            <div className="relative h-28 w-28 overflow-hidden rounded-xl sm:h-32 sm:w-32">
              <Image src={`${IMG}/bowl-saludable-delivery.jpg`} alt="" fill sizes="128px" className="object-cover" priority />
            </div>
            <p className="mt-1.5 text-center font-display text-sm font-bold text-[#201b51]">Bowls</p>
          </div>
        </div>
      </div>

      {/* Celular */}
      <div className="absolute left-1/2 top-1/2 z-10 w-[260px] -translate-x-1/2 -translate-y-1/2 rotate-[-4deg] rounded-[2.6rem] border-[10px] border-[#120f33] bg-[#fffaf3] shadow-[0_40px_80px_-20px_rgba(32,27,81,0.55)]">
        <div className="mx-auto mt-2 h-1.5 w-16 rounded-full bg-[#120f33]/80" />
        <div className="relative mx-3 mt-3 h-24 overflow-hidden rounded-2xl">
          <Image src={`${IMG}/restaurante-interior.jpg`} alt="" fill sizes="240px" className="object-cover" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-[#201b51]/90 to-transparent" />
          <p className="absolute bottom-2 left-3 font-display text-lg font-bold text-white">La Parrilla</p>
          <span className="absolute right-2 top-2 rounded-full bg-[#25d366] px-2 py-0.5 text-[9px] font-bold text-white">Abierto</span>
        </div>
        <div className="flex gap-1.5 overflow-hidden px-3 py-2.5 text-[10px] font-semibold">
          <span className="rounded-full bg-[#201b51] px-2.5 py-1 text-white">Todo</span>
          <span className="rounded-full bg-white px-2.5 py-1 text-[#201b51] ring-1 ring-slate-200">Platos</span>
          <span className="rounded-full bg-white px-2.5 py-1 text-[#201b51] ring-1 ring-slate-200">Bebidas</span>
        </div>
        <div className="space-y-2 px-3">
          {MENU_ITEMS.slice(0, 3).map((m) => (
            <div key={m.name} className="flex items-center gap-2 rounded-xl bg-white p-1.5 shadow-sm">
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                <Image src={m.img} alt="" fill sizes="44px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-bold text-[#201b51]">{m.name}</p>
                <p className="text-[10px] font-semibold text-[#b36b00]">${m.price}</p>
              </div>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f29200] text-xs font-bold text-[#201b51]">+</span>
            </div>
          ))}
        </div>
        <div className="m-3 flex items-center justify-between rounded-2xl bg-[#201b51] px-3 py-2.5 text-[11px] font-semibold text-white">
          <span className="flex items-center gap-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#f29200] text-[10px] text-[#201b51]">3</span>
            Ver pedido
          </span>
          <span>$27.75</span>
        </div>
      </div>

      {/* Notificación de WhatsApp */}
      <div className="absolute right-0 top-10 z-20 sm:-right-4">
        <div className="anim-float-x">
          <div className="w-56 rounded-2xl bg-white p-3 shadow-2xl ring-1 ring-black/5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#25d366] text-white">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">Nuevo pedido #128</p>
                <p className="text-[11px] text-slate-500">Delivery · $27.75</p>
              </div>
            </div>
            <p className="mt-2 rounded-lg bg-[#dcf8c6] px-2 py-1.5 text-[11px] leading-snug text-slate-700">
              1x Hamburguesa doble + queso extra, 1x Pizza a la leña, 1x Bowl de pollo
            </p>
          </div>
        </div>
      </div>

      {/* Sello */}
      <SpinningBadge text="Sin comisión por pedido • " className="absolute -bottom-2 left-2 z-20 text-[#201b51] sm:left-6">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#201b51] text-[#f29200]">
          <QrCode className="h-7 w-7" />
        </span>
      </SpinningBadge>
    </div>
  );
}

export default function MenuDigitalPage() {
  return (
    <div className={`${display.variable} bg-[#fff6ea] text-slate-800`}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "SoftwareApplication",
              name: "Klibix Food",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              url: URL,
              description: DESCRIPTION,
              offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: "14.99", highPrice: "29.99", offerCount: 2 },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Menú digital para restaurantes", item: URL },
              ],
            },
            faqJsonLd(FAQ),
          ],
        }}
      />
      <SiteHeader cta={{ href: REGISTER_FOOD, label: "Crear mi menú" }} />

      <main className="overflow-x-clip">
        {/* Hero */}
        <section className="relative">
          <div className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:radial-gradient(#201b51_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:pb-24 lg:pt-16">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-[#201b51] px-3.5 py-1.5 text-sm font-semibold text-white">
                <UtensilsCrossed className="h-4 w-4 text-[#f29200]" aria-hidden />
                Klibix Food
              </p>
              <h1 className="mt-6 font-display text-[2.75rem] font-extrabold leading-[0.95] tracking-tight text-[#201b51] sm:text-6xl lg:text-7xl">
                Menú digital para restaurantes{" "}
                <span className="relative inline-block whitespace-nowrap">
                  <span className="relative z-10">que vende solo</span>
                  <span className="absolute inset-x-[-0.15em] bottom-[0.08em] z-0 h-[0.38em] -rotate-1 rounded-sm bg-[#f29200]" aria-hidden />
                </span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-600">
                Tu carta con fotos, extras y combos en un código QR. Tus clientes piden desde el celular, por delivery, para
                retirar o en la mesa, y el pedido te llega directo a <strong className="text-[#201b51]">WhatsApp</strong>.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <PrimaryCta href={REGISTER_FOOD}>Crear mi menú gratis</PrimaryCta>
                <a
                  href="#como-funciona"
                  className="inline-flex items-center justify-center rounded-xl px-6 py-3.5 font-semibold text-[#201b51] ring-2 ring-[#201b51]/15 transition hover:bg-white"
                >
                  Ver cómo funciona
                </a>
              </div>
              <ul className="mt-8 grid max-w-md grid-cols-2 gap-3 text-sm font-medium text-[#201b51]">
                {["3 días gratis, sin tarjeta", "Sin comisión por pedido", "Sin descargar apps", "Lo armas tú mismo"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#201b51] text-[#f29200]">
                      <Check className="h-3 w-3" aria-hidden />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <HeroPhone />
          </div>
        </section>

        {/* Marquesina */}
        <div className="relative z-10 -my-2 -rotate-[1.5deg] bg-[#201b51] py-4 text-white shadow-xl" aria-hidden>
          <div className="flex w-max anim-marquee">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0 items-center">
                {CUISINES.map((c) => (
                  <span key={c} className="flex items-center font-display text-2xl font-bold sm:text-3xl">
                    <span className="px-6">{c}</span>
                    <span className="text-[#f29200]">✺</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Cómo funciona */}
        <section id="como-funciona" className="scroll-mt-20 bg-[#fff6ea] py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
                Del QR a la cocina <span className="text-[#f29200]">en 4 pasos</span>
              </h2>
              <p className="max-w-lg text-lg text-slate-600 lg:justify-self-end">
                Un menú digital con pedidos ordena tu servicio: menos llamadas, menos errores y más tiempo para cocinar.
              </p>
            </div>
            <ol className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <Reveal delay={i * 100} className="h-full">
                    <div className="group h-full rounded-[2rem] bg-white p-7 shadow-sm ring-1 ring-[#201b51]/5 transition hover:-translate-y-1 hover:shadow-xl">
                      <span
                        className="block font-display text-7xl font-extrabold leading-none text-transparent transition group-hover:text-[#f29200]"
                        style={{ WebkitTextStroke: "2px #201b51" }}
                      >
                        0{i + 1}
                      </span>
                      <h3 className="mt-6 font-display text-2xl font-bold text-[#201b51]">{s.title}</h3>
                      <p className="mt-2 leading-relaxed text-slate-600">{s.text}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Bento de funciones */}
        <section className="bg-white py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#b36b00]">Funciones</p>
            <h2 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
              Una carta digital que trabaja como un mesero más
            </h2>

            <div className="mt-14 grid auto-rows-[minmax(220px,auto)] gap-5 md:grid-cols-4">
              {/* Fotos */}
              <article className="group relative overflow-hidden rounded-[2rem] md:col-span-2 md:row-span-2">
                <Image
                  src={`${IMG}/hamburguesa-menu-digital.jpg`}
                  alt="Hamburguesa doble con queso en un menú digital"
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#120f33] via-[#120f33]/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-8 text-white">
                  <span className="inline-block rounded-full bg-[#f29200] px-3 py-1 text-xs font-bold text-[#201b51]">Fotos que abren el apetito</span>
                  <h3 className="mt-4 font-display text-3xl font-bold sm:text-4xl">Tu menú con fotos, categorías y descripciones</h3>
                  <p className="mt-2 max-w-md text-white/75">Organiza tus platos por categoría y destaca los más pedidos. Se ve increíble en cualquier celular.</p>
                </div>
              </article>

              {/* Extras */}
              <article className="rounded-[2rem] bg-[#fff6ea] p-7 md:col-span-2">
                <h3 className="font-display text-2xl font-bold text-[#201b51]">Extras, opciones y combos</h3>
                <p className="mt-1 text-slate-600">Que el cliente personalice su pedido y suba el ticket promedio.</p>
                <div className="mt-5 flex flex-wrap gap-2" aria-hidden>
                  {["+ Queso extra $1.00", "+ Tocino $1.50", "Término medio", "Sin cebolla", "Combo papas + bebida $3.50"].map((c, i) => (
                    <span
                      key={c}
                      className={`rounded-full px-3.5 py-2 text-sm font-semibold ${i === 4 ? "bg-[#201b51] text-white" : "bg-white text-[#201b51] ring-1 ring-[#201b51]/10"}`}
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </article>

              {/* Modalidades */}
              <article className="rounded-[2rem] bg-[#201b51] p-7 text-white">
                <h3 className="font-display text-2xl font-bold">Delivery, retiro o mesa</h3>
                <div className="mt-5 grid grid-cols-3 gap-1 rounded-2xl bg-white/10 p-1 text-center text-xs font-semibold" aria-hidden>
                  <span className="flex flex-col items-center gap-1 rounded-xl bg-[#f29200] py-2.5 text-[#201b51]">
                    <Bike className="h-4 w-4" />
                    Delivery
                  </span>
                  <span className="flex flex-col items-center gap-1 py-2.5">
                    <ShoppingBag className="h-4 w-4" />
                    Retiro
                  </span>
                  <span className="flex flex-col items-center gap-1 py-2.5">
                    <Store className="h-4 w-4" />
                    Mesa
                  </span>
                </div>
                <p className="mt-4 text-sm text-white/70">Activa solo lo que ofreces, con tu horario, costo de envío y pedido mínimo.</p>
              </article>

              {/* QR */}
              <article className="flex flex-col rounded-[2rem] bg-[#f29200] p-7 text-[#201b51]">
                <h3 className="font-display text-2xl font-bold">Tu QR, listo para imprimir</h3>
                <div className="mt-4 w-28 rotate-3 rounded-2xl bg-white p-2.5 shadow-lg">
                  <FakeQr />
                </div>
                <p className="mt-4 text-sm font-medium">Para mesas, vitrinas, volantes y redes sociales.</p>
              </article>

              {/* Panel en vivo */}
              <article className="rounded-[2rem] bg-white p-7 ring-1 ring-slate-200 md:col-span-2">
                <div className="flex items-center gap-2">
                  <ChefHat className="h-6 w-6 text-[#f29200]" aria-hidden />
                  <h3 className="font-display text-2xl font-bold text-[#201b51]">Panel de pedidos en vivo</h3>
                </div>
                <p className="mt-1 text-slate-600">Cada pedido entra al instante y avanza por estados hasta la entrega.</p>
                <div className="mt-5 grid grid-cols-3 gap-3 text-xs" aria-hidden>
                  {[
                    { s: "Nuevo", c: "bg-[#f29200]/15 text-[#b36b00]", o: "#128 · Mesa 4" },
                    { s: "En cocina", c: "bg-[#201b51]/10 text-[#201b51]", o: "#127 · Delivery" },
                    { s: "Listo", c: "bg-emerald-100 text-emerald-700", o: "#126 · Retiro" },
                  ].map((o) => (
                    <div key={o.s} className="rounded-xl border border-slate-200 p-3">
                      <span className={`rounded-full px-2 py-0.5 font-bold ${o.c}`}>{o.s}</span>
                      <p className="mt-2 font-semibold text-slate-800">{o.o}</p>
                      <div className="mt-2 h-1.5 w-3/4 rounded bg-slate-100" />
                      <div className="mt-1 h-1.5 w-1/2 rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              </article>

              {/* Pagos */}
              <article className="rounded-[2rem] bg-[#e8e6f1] p-7 md:col-span-1">
                <h3 className="font-display text-2xl font-bold text-[#201b51]">Cobra como prefieras</h3>
                <div className="mt-4 flex flex-wrap gap-1.5" aria-hidden>
                  {["Efectivo", "Transferencia", "Tarjeta", "Deuna", "Payphone"].map((p) => (
                    <span key={p} className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-[#201b51]">
                      {p}
                    </span>
                  ))}
                </div>
              </article>

              {/* Plantillas */}
              <article className="rounded-[2rem] bg-white p-7 ring-1 ring-slate-200">
                <Palette className="h-6 w-6 text-[#f29200]" aria-hidden />
                <h3 className="mt-3 font-display text-2xl font-bold text-[#201b51]">Plantillas de menú</h3>
                <p className="mt-1 text-sm text-slate-600">Elige entre 5 estilos de carta y ajústala a tu marca.</p>
              </article>
            </div>
          </div>
        </section>

        {/* Comparación */}
        <section className="relative overflow-hidden bg-[#201b51] py-24 text-white sm:py-32">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-[#f29200]/20 blur-3xl" />
          <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center font-display text-4xl font-extrabold leading-none tracking-tight sm:text-6xl">
              Tus pedidos, <span className="text-[#f29200]">tus clientes</span>, tu ganancia
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-center text-lg text-white/70">
              Las apps de delivery te traen visibilidad, pero se quedan con parte de cada venta. Con tu propio menú digital,
              los pedidos llegan directo a ti.
            </p>
            <div className="mt-14 overflow-hidden rounded-[2rem] bg-white text-slate-800">
              <div className="grid grid-cols-[1.3fr_1fr_1fr] bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 sm:text-sm">
                <span className="p-4 sm:p-5" />
                <span className="p-4 text-center sm:p-5">Apps de delivery</span>
                <span className="bg-[#f29200] p-4 text-center text-[#201b51] sm:p-5">Klibix Food</span>
              </div>
              {COMPARE.map((r) => (
                <div key={r.label} className="grid grid-cols-[1.3fr_1fr_1fr] border-t border-slate-100 text-sm sm:text-base">
                  <span className="p-4 font-semibold text-[#201b51] sm:p-5">{r.label}</span>
                  <span className="flex items-center justify-center gap-1.5 p-4 text-center text-slate-500 sm:p-5">
                    <X className="hidden h-4 w-4 shrink-0 text-red-400 sm:block" aria-hidden />
                    {r.apps}
                  </span>
                  <span className="flex items-center justify-center gap-1.5 bg-[#fff6ea] p-4 text-center font-semibold text-[#201b51] sm:p-5">
                    <Check className="hidden h-4 w-4 shrink-0 text-[#f29200] sm:block" aria-hidden />
                    {r.us}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tipos de negocio */}
        <section className="py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="max-w-3xl font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-6xl">
              Una carta digital para cada cocina
            </h2>
            <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-5">
              {CATEGORIES.map((c, i) => (
                <Reveal key={c.label} delay={i * 80} className={i === 0 ? "col-span-2 md:col-span-1" : ""}>
                  <figure className={`group relative h-72 overflow-hidden rounded-[2rem] ${i % 2 ? "md:mt-10" : ""}`}>
                    <Image
                      src={c.img}
                      alt={`Menú digital para ${c.label.toLowerCase()}`}
                      fill
                      sizes="(min-width: 768px) 20vw, 50vw"
                      className="object-cover transition duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                    <figcaption className="absolute bottom-4 left-4 right-4 font-display text-xl font-bold leading-tight text-white">{c.label}</figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Precios */}
        <section id="precios" className="scroll-mt-20 bg-white py-24 sm:py-32">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 className="font-display text-4xl font-extrabold tracking-tight text-[#201b51] sm:text-6xl">Precio fijo. Pedidos ilimitados.</h2>
              <p className="mt-4 text-lg text-slate-600">3 días gratis sin tarjeta. Precios mensuales en dólares, sin comisión por pedido.</p>
            </div>
            <div className="mt-14 grid gap-6 md:grid-cols-2">
              {PLANS.map((p) => (
                <div
                  key={p.name}
                  className={`relative flex flex-col rounded-[2rem] p-9 ${p.highlight ? "bg-[#201b51] text-white shadow-2xl md:-rotate-1" : "bg-[#fff6ea] text-[#201b51]"}`}
                >
                  {p.highlight ? (
                    <span className="absolute -top-4 right-8 rotate-3 rounded-full bg-[#f29200] px-4 py-1.5 text-sm font-bold text-[#201b51]">Más elegido</span>
                  ) : null}
                  <p className="font-display text-2xl font-bold">{p.name}</p>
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
                    href={REGISTER_FOOD}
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
        <section className="py-24 sm:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
            <div>
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-5xl">
                Preguntas sobre el menú digital
              </h2>
              <p className="mt-4 text-slate-600">¿Te queda alguna duda? Crea tu cuenta y te ayudamos a publicar tu menú.</p>
              <div className="mt-8 hidden lg:block">
                <SpinningBadge text="Pedidos por WhatsApp • " size={160} className="text-[#201b51]">
                  <Bell className="h-8 w-8 text-[#f29200]" />
                </SpinningBadge>
              </div>
            </div>
            <FaqList items={FAQ} />
          </div>
        </section>

        {/* CTA final */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem]">
            <Image src={`${IMG}/platos-restaurante-mesa.jpg`} alt="Platos de un restaurante servidos en la mesa" fill sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-[#201b51]/85" />
            <div className="relative px-6 py-20 text-center text-white sm:px-16 sm:py-28">
              <h2 className="mx-auto max-w-3xl font-display text-4xl font-extrabold leading-none tracking-tight sm:text-6xl">
                Hoy publicas tu menú. <span className="text-[#f29200]">Mañana recibes pedidos.</span>
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-lg text-white/75">Crea tu menú digital con QR y pedidos por WhatsApp. 3 días gratis, sin tarjeta.</p>
              <div className="mt-9">
                <PrimaryCta href={REGISTER_FOOD}>Crear mi menú digital</PrimaryCta>
              </div>
              <p className="mt-6 text-sm text-white/60">
                ¿Además quieres una página web o tienda online?{" "}
                <Link href="/tienda-online" className="font-semibold text-white underline underline-offset-4">
                  Conoce Klibix Shop
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
