import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bike,
  CalendarCheck,
  Check,
  ChevronDown,
  CreditCard,
  Globe,
  Inbox,
  LayoutTemplate,
  Megaphone,
  MessageCircle,
  MousePointerClick,
  Newspaper,
  QrCode,
  Rocket,
  Search,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import Reveal from "@/components/landing/reveal";
import { PrimaryCta, REGISTER_FOOD, REGISTER_SHOP, SITE_URL, SiteFooter, SiteHeader } from "@/components/landing/site";

/*
 * Página de inicio pública de klibix.com (captación de clientes + SEO).
 *
 * Keyword principal: "crear página web para tu negocio".
 * Secundarias: "tienda online", "menú digital para restaurantes", "menú digital QR",
 * "pedidos por WhatsApp", "página web con dominio propio", "creador de páginas web" (Ecuador / Latam).
 *
 * Precios: copia de DEFAULT_PLANS / DEFAULT_FOOD_PLANS (packages/shared/src/constants).
 * El endpoint /plans exige sesión, así que si cambian los planes en el panel, actualiza PRICING.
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
    "diseño web para pymes",
  ],
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Klibix",
    locale: "es_EC",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

const STEPS = [
  {
    icon: LayoutTemplate,
    title: "Elige una plantilla",
    text: "Parte de un diseño profesional pensado para tu tipo de negocio. Nada de empezar con una hoja en blanco.",
  },
  {
    icon: MousePointerClick,
    title: "Personalízala a tu gusto",
    text: "Cambia textos, fotos, colores y secciones con el editor visual. Lo que ves es lo que se publica.",
  },
  {
    icon: Rocket,
    title: "Publica y recibe clientes",
    text: "Sale en línea con tu dominio propio y certificado de seguridad. Los mensajes y pedidos llegan a tu panel.",
  },
];

const FEATURES = [
  { icon: LayoutTemplate, title: "Editor visual y plantillas", text: "Arma tu página web arrastrando secciones. Se ve bien en celular, tablet y computadora." },
  { icon: ShoppingCart, title: "Tienda online completa", text: "Catálogo, carrito, cupones de descuento y pagos en línea con tarjeta." },
  { icon: Globe, title: "Dominio propio y SSL", text: "Usa tunegocio.com o empieza con un subdominio gratis. HTTPS incluido." },
  { icon: Search, title: "SEO para aparecer en Google", text: "Títulos, descripciones, sitemap y datos para buscadores en cada página." },
  { icon: Inbox, title: "Leads y formularios", text: "Cada contacto queda guardado en tu panel y lo puedes exportar cuando quieras." },
  { icon: MessageCircle, title: "Botón y mensajes de WhatsApp", text: "Que tus clientes te escriban en un toque desde cualquier página." },
  { icon: CalendarCheck, title: "Reservas y citas", text: "Agenda en línea para consultorios, barberías, salones y servicios." },
  { icon: Newspaper, title: "Blog", text: "Publica artículos que atraen visitas desde Google mes a mes." },
  { icon: Megaphone, title: "Popups y marketing", text: "Promociones, captura de correos, Google Analytics y Meta Pixel." },
  { icon: BarChart3, title: "Analítica", text: "Visitas, páginas más vistas y de dónde llegan tus clientes." },
  { icon: Smartphone, title: "App móvil", text: "Revisa pedidos, leads y ventas desde tu celular." },
  { icon: Users, title: "Equipo y permisos", text: "Invita a tu equipo con roles: ventas, marketing, facturación." },
];

const FOOD_POINTS = [
  "Menú con fotos, categorías, extras y combos",
  "Pedidos por delivery, para retirar o en mesa",
  "Cada pedido llega directo a tu WhatsApp",
  "Código QR para tus mesas, volantes y redes",
  "Panel de pedidos en vivo y ventas del día",
  "Cobra en efectivo, transferencia, tarjeta, Deuna o Payphone",
];

const INDUSTRIES = [
  "Restaurantes",
  "Cafeterías",
  "Food trucks",
  "Tiendas de ropa",
  "Ferreterías",
  "Clínicas y consultorios",
  "Barberías y salones",
  "Gimnasios",
  "Consultoras",
  "Abogados",
  "Inmobiliarias",
  "Agencias",
  "Freelancers",
  "Emprendedores",
];

type Plan = { name: string; price: string; tagline: string; features: string[]; highlight?: boolean; href: string };

const PRICING: { id: string; label: string; icon: typeof Store; plans: Plan[] }[] = [
  {
    id: "shop",
    label: "Klibix Shop · Páginas web y tiendas online",
    icon: Store,
    plans: [
      {
        name: "Pro",
        price: "29.99",
        tagline: "Para negocios que quieren vender y aparecer en Google.",
        features: ["3 sitios web", "Dominio personalizado", "SEO avanzado", "Formularios y leads ilimitados", "Integración con WhatsApp", "Google Analytics y Meta Pixel"],
        highlight: true,
        href: REGISTER_SHOP,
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
    label: "Klibix Food · Menú digital con pedidos",
    icon: UtensilsCrossed,
    plans: [
      {
        name: "Food Básico",
        price: "14.99",
        tagline: "Todo para empezar a recibir pedidos en línea.",
        features: ["Menú digital ilimitado", "Pedidos por WhatsApp", "Delivery, retiro y mesa", "Código QR", "Panel de pedidos en vivo"],
        href: REGISTER_FOOD,
      },
      {
        name: "Food Pro",
        price: "29.99",
        tagline: "Para restaurantes con más movimiento y equipo.",
        features: ["Todo lo de Básico", "Hasta 5 usuarios", "Reportes de ventas", "Notificaciones en la app móvil", "Soporte prioritario"],
        highlight: true,
        href: REGISTER_FOOD,
      },
    ],
  },
];

const FAQ = [
  {
    q: "¿Necesito saber programar para crear la página web de mi negocio?",
    a: "No. Eliges una plantilla y cambias textos, fotos y colores con un editor visual. Si sabes usar redes sociales, sabes usar Klibix.",
  },
  {
    q: "¿Cuánto cuesta tener una página web con Klibix?",
    a: "Puedes probar gratis durante 3 días, sin tarjeta. Después, Klibix Shop cuesta desde $29.99 al mes y el menú digital de Klibix Food desde $14.99 al mes, en dólares. Sin costos de instalación.",
  },
  {
    q: "¿Puedo usar mi propio dominio (.com, .ec u otro)?",
    a: "Sí. Conectas un dominio que ya tienes o compras uno nuevo desde el panel. Mientras tanto, tu sitio funciona con un subdominio gratuito, y el certificado de seguridad (HTTPS) va incluido.",
  },
  {
    q: "¿Puedo vender en línea y cobrar con tarjeta?",
    a: "Sí. Klibix Shop incluye tienda online con catálogo, carrito, cupones y pagos en línea. También puedes recibir pedidos por WhatsApp.",
  },
  {
    q: "¿Cómo funciona el menú digital para restaurantes?",
    a: "Subes tus platos con fotos, precios y extras. Tus clientes abren el menú desde un código QR o un enlace, arman su pedido para delivery, retiro o mesa, y el pedido te llega por WhatsApp y al panel de pedidos en vivo.",
  },
  {
    q: "¿Mi página aparecerá en Google?",
    a: "Klibix genera automáticamente sitemap, títulos y descripciones, y te deja ajustar el SEO de cada página. Con el blog puedes publicar contenido que atraiga visitas. El posicionamiento depende también de tu contenido y tu competencia.",
  },
  {
    q: "¿Puedo cancelar cuando quiera?",
    a: "Sí. Los planes son mensuales, sin contratos de permanencia.",
  },
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: "Klibix",
      url: SITE_URL,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Klibix",
      inLanguage: "es",
      publisher: { "@id": `${SITE_URL}/#org` },
    },
    {
      "@type": "SoftwareApplication",
      name: "Klibix",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Android",
      description: DESCRIPTION,
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "USD",
        lowPrice: "14.99",
        highPrice: "79.99",
        offerCount: 4,
      },
      publisher: { "@id": `${SITE_URL}/#org` },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

function SectionHeading({ eyebrow, title, text, light = false }: { eyebrow: string; title: string; text?: string; light?: boolean }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className={`text-sm font-semibold uppercase tracking-widest ${light ? "text-[#f7a41a]" : "text-[#b36b00]"}`}>{eyebrow}</p>
      <h2 className={`mt-3 text-3xl font-bold tracking-tight sm:text-4xl ${light ? "text-white" : "text-[#201b51]"}`}>{title}</h2>
      {text ? <p className={`mt-4 text-lg ${light ? "text-white/70" : "text-slate-600"}`}>{text}</p> : null}
    </div>
  );
}

/** Ilustración del hero: navegador con un sitio + celular con el menú digital. Solo CSS. */
function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-xl lg:max-w-none" aria-hidden>
      <div className="absolute -inset-6 rounded-[2rem] bg-[#f29200]/20 blur-3xl" />
      {/* Navegador */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
          <span className="ml-3 flex-1 truncate rounded-md bg-white px-3 py-1 text-xs text-slate-500 ring-1 ring-slate-200">
            🔒 tunegocio.com
          </span>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-5">
          <div className="sm:col-span-3">
            <div className="h-2.5 w-20 rounded-full bg-[#f29200]" />
            <div className="mt-3 h-4 w-11/12 rounded bg-[#201b51]" />
            <div className="mt-2 h-4 w-3/4 rounded bg-[#201b51]" />
            <div className="mt-4 space-y-1.5">
              <div className="h-2 w-full rounded bg-slate-200" />
              <div className="h-2 w-5/6 rounded bg-slate-200" />
            </div>
            <div className="mt-5 flex gap-2">
              <div className="h-8 w-28 rounded-lg bg-[#f29200]" />
              <div className="h-8 w-20 rounded-lg ring-1 ring-slate-300" />
            </div>
          </div>
          <div className="hidden rounded-xl bg-gradient-to-br from-[#463668] to-[#201b51] sm:col-span-2 sm:block" />
        </div>
        <div className="grid grid-cols-3 gap-3 px-5 pb-5">
          {["$24.90", "$18.50", "$32.00"].map((p) => (
            <div key={p} className="rounded-lg border border-slate-200 p-2">
              <div className="h-14 rounded-md bg-slate-100" />
              <div className="mt-2 h-2 w-3/4 rounded bg-slate-200" />
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#201b51]">{p}</span>
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[#201b51] text-[10px] text-white">+</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* Celular con menú */}
      <div className="absolute -bottom-10 -right-2 hidden w-44 rounded-[1.75rem] border-[6px] border-[#120f33] bg-white shadow-2xl sm:block lg:-right-8">
        <div className="rounded-t-[1.3rem] bg-[#201b51] px-3 pb-3 pt-4 text-white">
          <p className="text-[10px] uppercase tracking-wider text-white/60">Menú digital</p>
          <p className="text-sm font-bold">La Parrilla</p>
        </div>
        <div className="space-y-2 p-2.5">
          {["Hamburguesa clásica", "Papas rústicas", "Limonada"].map((item, i) => (
            <div key={item} className="flex items-center gap-2 rounded-lg border border-slate-100 p-1.5">
              <div className="h-8 w-8 shrink-0 rounded-md bg-orange-100" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-semibold text-slate-800">{item}</p>
                <p className="text-[10px] text-slate-500">${["8.50", "3.00", "2.25"][i]}</p>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-center gap-1 rounded-lg bg-[#25d366] py-1.5 text-[10px] font-semibold text-white">
            <MessageCircle className="h-3 w-3" /> Pedir por WhatsApp
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="bg-white text-slate-800">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />

      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#201b51] text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(242,146,0,0.18),transparent_55%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-24 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-2 lg:px-8 lg:pb-32">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-white/85 ring-1 ring-white/15">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f29200]" />
                Páginas web, tiendas online y menús digitales
              </p>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
                Crea la página web de tu negocio y <span className="text-[#f29200]">empieza a vender en línea</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-white/75">
                Sin programar y sin depender de nadie. Tu sitio o tienda online con dominio propio, pagos en línea y
                SEO para que te encuentren en Google. ¿Tienes restaurante? Menú digital con pedidos directo a tu WhatsApp.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <PrimaryCta href={REGISTER_SHOP}>Crear mi página web</PrimaryCta>
                <Link
                  href={REGISTER_FOOD}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/10"
                >
                  <UtensilsCrossed className="h-4 w-4" aria-hidden />
                  Tengo un restaurante
                </Link>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
                {["3 días gratis", "Sin tarjeta de crédito", "Soporte en español"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-[#f29200]" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <HeroVisual />
          </div>
        </section>

        {/* Soluciones */}
        <section id="soluciones" className="scroll-mt-20 bg-slate-50 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Dos soluciones, un solo panel"
              title="Todo lo que tu negocio necesita para vender en internet"
              text="Elige la herramienta que encaja con tu negocio. Empiezas en minutos y la administras desde la web o el celular."
            />
            <div className="mt-14 grid gap-6 lg:grid-cols-2">
              {[
                {
                  icon: Store,
                  name: "Klibix Shop",
                  title: "Página web y tienda online",
                  text: "Para negocios, marcas y profesionales que quieren una web propia para mostrarse, captar clientes y vender.",
                  points: ["Plantillas profesionales y editor visual", "Tienda con carrito, cupones y pagos en línea", "Dominio propio, SEO, blog, reservas y leads"],
                  example: "Tiendas, empresas, servicios, consultorios, portafolios",
                  cta: "Crear mi página web",
                  href: REGISTER_SHOP,
                  more: "/tienda-online",
                },
                {
                  icon: UtensilsCrossed,
                  name: "Klibix Food",
                  title: "Menú digital con pedidos",
                  text: "Para restaurantes y negocios de comida que quieren recibir pedidos desde un menú en línea, sin pagar comisiones por pedido.",
                  points: ["Menú con fotos, categorías, extras y combos", "Delivery, retiro o en mesa, directo a tu WhatsApp", "Panel de pedidos en vivo y ventas del día"],
                  example: "Restaurantes, hamburgueserías, cafeterías, food trucks",
                  cta: "Crear mi menú digital",
                  href: REGISTER_FOOD,
                  more: "/menu-digital",
                },
              ].map((p, i) => (
                <Reveal key={p.name} delay={i * 120}>
                  <article className="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-8 shadow-sm transition hover:shadow-lg sm:p-10">
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#201b51] text-[#f29200]">
                        <p.icon className="h-6 w-6" aria-hidden />
                      </span>
                      <span className="text-sm font-semibold uppercase tracking-wider text-[#b36b00]">{p.name}</span>
                    </div>
                    <h3 className="mt-5 text-2xl font-bold text-[#201b51]">{p.title}</h3>
                    <p className="mt-3 text-slate-600">{p.text}</p>
                    <ul className="mt-6 space-y-3">
                      {p.points.map((pt) => (
                        <li key={pt} className="flex gap-3 text-slate-700">
                          <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#f29200]" aria-hidden />
                          {pt}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-6 text-sm text-slate-500">Ideal para: {p.example}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-8">
                      <Link href={p.href} className="inline-flex items-center gap-2 rounded-lg bg-[#201b51] px-4 py-2.5 font-semibold text-white hover:bg-[#120f33]">
                        {p.cta} <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                      <Link href={p.more} className="font-semibold text-[#201b51] underline underline-offset-4 hover:text-[#b36b00]">
                        Conocer {p.name}
                      </Link>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Cómo funciona"
              title="Tu negocio en línea en tres pasos"
              text="Sin agencias, sin esperas y sin facturas por cada cambio."
            />
            <ol className="mt-14 grid gap-8 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <Reveal delay={i * 120} className="h-full">
                    <div className="relative h-full rounded-2xl border border-slate-200 p-8">
                      <span className="absolute right-6 top-6 text-5xl font-black text-slate-100">{i + 1}</span>
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f29200]/15 text-[#b36b00]">
                        <s.icon className="h-6 w-6" aria-hidden />
                      </span>
                      <h3 className="mt-5 text-xl font-semibold text-[#201b51]">{s.title}</h3>
                      <p className="mt-2 text-slate-600">{s.text}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Funciones */}
        <section id="funciones" className="scroll-mt-20 bg-slate-50 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Funciones"
              title="Mucho más que una página web"
              text="Todo lo que antes necesitaba cinco herramientas distintas, en un solo lugar."
            />
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-2xl bg-white p-6 ring-1 ring-slate-200">
                  <f.icon className="h-6 w-6 text-[#f29200]" aria-hidden />
                  <h3 className="mt-4 font-semibold text-[#201b51]">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Restaurantes */}
        <section id="restaurantes" className="scroll-mt-20 overflow-hidden bg-[#201b51] py-20 text-white sm:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-[#f7a41a]">Klibix Food para restaurantes</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Menú digital QR con pedidos directo a tu WhatsApp
              </h2>
              <p className="mt-4 text-lg text-white/70">
                Deja de tomar pedidos a mano y de pagar comisiones a las apps de delivery. Tus clientes eligen, personalizan y
                envían el pedido; tú lo recibes ordenado, con el total calculado.
              </p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {FOOD_POINTS.map((p) => (
                  <li key={p} className="flex gap-3 text-white/85">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#f29200]" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
              <div className="mt-10">
                <PrimaryCta href={REGISTER_FOOD}>Crear mi menú digital</PrimaryCta>
              </div>
            </div>
            <Reveal>
              <div className="grid grid-cols-2 gap-4" aria-hidden>
                {[
                  { icon: QrCode, title: "Escanea", text: "El cliente abre tu menú desde el QR de la mesa o tu Instagram." },
                  { icon: ShoppingCart, title: "Arma su pedido", text: "Elige platos, extras y combos. El total se calcula solo." },
                  { icon: MessageCircle, title: "Te llega a WhatsApp", text: "Pedido completo, con dirección o número de mesa." },
                  { icon: Bike, title: "Entregas", text: "Lo sigues en el panel en vivo hasta que sale de cocina." },
                ].map((c, i) => (
                  <div key={c.title} className={`rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 ${i % 2 ? "translate-y-6" : ""}`}>
                    <c.icon className="h-7 w-7 text-[#f29200]" />
                    <p className="mt-4 font-semibold">{c.title}</p>
                    <p className="mt-1 text-sm text-white/65">{c.text}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Para quién */}
        <section className="py-20 sm:py-24">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Para quién es" title="Hecho para negocios como el tuyo" />
            <ul className="mt-10 flex flex-wrap justify-center gap-3">
              {INDUSTRIES.map((n) => (
                <li key={n} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                  {n}
                </li>
              ))}
            </ul>
            <div className="mt-14 grid gap-6 text-left sm:grid-cols-3">
              {[
                { icon: ShieldCheck, title: "Seguro y siempre en línea", text: "HTTPS en todos los sitios y servidores en la nube de Google." },
                { icon: CreditCard, title: "Precios claros en dólares", text: "Un pago mensual. Sin instalación, sin comisión por venta y sin permanencia." },
                { icon: MessageCircle, title: "Soporte en español", text: "Te ayudamos a publicar tu sitio desde el primer día." },
              ].map((b) => (
                <div key={b.title} className="flex gap-4">
                  <b.icon className="h-6 w-6 shrink-0 text-[#f29200]" aria-hidden />
                  <div>
                    <h3 className="font-semibold text-[#201b51]">{b.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{b.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Precios */}
        <section id="precios" className="scroll-mt-20 bg-slate-50 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Precios"
              title="Empieza gratis, paga solo cuando estés listo"
              text="Todos los planes incluyen 3 días de prueba sin tarjeta. Precios mensuales en dólares (USD)."
            />
            <div className="mt-14 space-y-14">
              {PRICING.map((group) => (
                <div key={group.id}>
                  <h3 className="flex items-center justify-center gap-2 text-center text-lg font-semibold text-[#201b51]">
                    <group.icon className="h-5 w-5 text-[#f29200]" aria-hidden />
                    {group.label}
                  </h3>
                  <div className="mx-auto mt-6 grid max-w-4xl gap-6 md:grid-cols-2">
                    {group.plans.map((plan) => (
                      <div
                        key={plan.name}
                        className={`relative flex flex-col rounded-3xl bg-white p-8 ${plan.highlight ? "ring-2 ring-[#f29200] shadow-xl" : "ring-1 ring-slate-200"}`}
                      >
                        {plan.highlight ? (
                          <span className="absolute -top-3 left-8 rounded-full bg-[#f29200] px-3 py-1 text-xs font-semibold text-[#201b51]">
                            Más elegido
                          </span>
                        ) : null}
                        <p className="text-lg font-semibold text-[#201b51]">{plan.name}</p>
                        <p className="mt-1 text-sm text-slate-500">{plan.tagline}</p>
                        <p className="mt-6">
                          <span className="text-4xl font-extrabold text-[#201b51]">${plan.price}</span>
                          <span className="text-slate-500"> /mes</span>
                        </p>
                        <ul className="mt-6 space-y-2.5 text-sm">
                          {plan.features.map((f) => (
                            <li key={f} className="flex gap-2.5 text-slate-700">
                              <Check className="h-4 w-4 shrink-0 text-[#f29200]" aria-hidden />
                              {f}
                            </li>
                          ))}
                        </ul>
                        <Link
                          href={plan.href}
                          className={`mt-8 rounded-xl px-5 py-3 text-center font-semibold transition ${
                            plan.highlight ? "bg-[#f29200] text-[#201b51] hover:bg-[#f7a41a]" : "bg-[#201b51] text-white hover:bg-[#120f33]"
                          }`}
                        >
                          Probar 3 días gratis
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="preguntas" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Preguntas frecuentes" title="Lo que nos preguntan antes de empezar" />
            <div className="mt-12 divide-y divide-slate-200 border-y border-slate-200">
              {FAQ.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left font-semibold text-[#201b51] [&::-webkit-details-marker]:hidden">
                    <h3>{f.q}</h3>
                    <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="mt-3 leading-relaxed text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className="px-4 pb-20 sm:px-6 lg:px-8">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#201b51] px-6 py-16 text-center text-white sm:px-16">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(242,146,0,0.25),transparent_60%)]" />
            <div className="relative">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Tu próximo cliente te está buscando en internet</h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-white/75">
                Crea tu página web, tu tienda online o tu menú digital hoy. Pruébalo 3 días gratis, sin tarjeta.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <PrimaryCta href={REGISTER_SHOP}>Crear mi página web</PrimaryCta>
                <Link
                  href={REGISTER_FOOD}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold ring-1 ring-white/30 transition hover:bg-white/10"
                >
                  Crear mi menú digital
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
