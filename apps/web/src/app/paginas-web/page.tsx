import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarCheck, Check, Globe, MessageCircle, Newspaper, Search, Users } from "lucide-react";
import {
  FaqList,
  JsonLd,
  PrimaryCta,
  REGISTER_SHOP,
  SITE_URL,
  SiteFooter,
  SiteHeader,
  display,
  faqJsonLd,
  type FaqItem,
} from "@/components/landing/site";

/*
 * Landing SEO de páginas web.
 * Keyword principal: "página web Ecuador". Secundarias: "creación de página web Ecuador", "diseño de página web Ecuador".
 * El inicio trabaja "crear página web para mi negocio". Precios: copia de DEFAULT_PLANS (packages/shared/src/constants).
 */

const URL = `${SITE_URL}/paginas-web`;
const TITLE = "Páginas web en Ecuador desde $29.99 al mes | Klibix";
const DESCRIPTION =
  "Crea la página web de tu negocio en Ecuador con una plantilla, dominio propio, formularios y WhatsApp. Sin programar. Prueba 3 días gratis, sin tarjeta.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    type: "website",
    url: URL,
    siteName: "Klibix",
    locale: "es_EC",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${SITE_URL}/images/landing/emprendedora-caja.jpg`, width: 1200, height: 800, alt: "Emprendedora gestionando su negocio" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const SCREENS = [
  { img: "/images/landing/plantillas/pagina-web-graduate.webp", alt: "Plantilla de página web Graduate en el celular", cls: "mt-16" },
  { img: "/images/landing/plantillas/pagina-web-prestige.webp", alt: "Plantilla de página web Prestige en el celular", cls: "mt-2" },
];

const FEATURES = [
  { icon: Globe, title: "Tu propio dominio", text: "Conecta el que ya tienes o compra uno desde el panel. HTTPS incluido." },
  { icon: MessageCircle, title: "WhatsApp a un toque", text: "El visitante te escribe con un botón, sin buscar tu número." },
  { icon: Users, title: "Formularios y contactos", text: "Cada mensaje queda guardado en tu panel para que le des seguimiento." },
  { icon: CalendarCheck, title: "Reservas en línea", text: "Recibe citas desde tu web, sin cruzar mensajes para encontrar un horario." },
  { icon: Newspaper, title: "Blog", text: "Publica novedades y respuestas a las dudas que más te hacen." },
  { icon: Search, title: "Lista para Google", text: "Sitemap automático, y título y descripción editables en cada página." },
];

const USES = [
  { title: "Consultorios y clínicas", text: "Servicios, horarios, ubicación y citas en línea." },
  { title: "Abogados y contadores", text: "Áreas de práctica, experiencia y un formulario para la primera consulta." },
  { title: "Academias y centros de estudio", text: "Cursos, fechas de inicio e inscripción de interesados." },
  { title: "Servicios a domicilio", text: "Zonas que atiendes, trabajos realizados y contacto por WhatsApp." },
  { title: "Gimnasios y estudios", text: "Planes, horarios de clases y reserva de una visita." },
  { title: "Emprendimientos", text: "Tu historia, tus productos y una tienda cuando estés listo para vender." },
];

const INCLUDES = [
  "Hasta 3 sitios web",
  "Dominio personalizado",
  "Formularios y contactos ilimitados",
  "WhatsApp, Google Analytics y Meta Pixel",
  "Tienda online incluida",
];

const FAQ: FaqItem[] = [
  {
    q: "¿Cuánto cuesta una página web en Klibix?",
    a: "El plan Pro cuesta $29.99 al mes e incluye hasta 3 sitios web. Puedes probar 3 días gratis, sin tarjeta. El dominio se paga aparte.",
  },
  {
    q: "¿Necesito un diseñador o programador?",
    a: "No. Eliges una plantilla y cambias textos, fotos y colores con un editor visual.",
  },
  {
    q: "¿Puedo vender desde mi página web?",
    a: "Sí. El mismo plan permite una tienda online con catálogo, carrito y cobros con Payphone o PayPal.",
  },
  {
    q: "¿Mi página web aparecerá en Google?",
    a: "Klibix genera el sitemap y te deja editar el título y la descripción de cada página. Aparecer arriba también depende de tu contenido, tu competencia y el tiempo.",
  },
  {
    q: "¿Qué pasa si cancelo?",
    a: "Tu plan sigue activo hasta el final del período pagado. Después conservamos tu contenido 30 días por si quieres reactivarlo.",
  },
];

const link = "font-semibold underline underline-offset-4";

export default function PaginasWebPage() {
  return (
    <div className={`${display.variable} bg-white text-slate-800`}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "SoftwareApplication",
              name: "Klibix",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Web",
              url: URL,
              description: DESCRIPTION,
              offers: { "@type": "Offer", priceCurrency: "USD", price: "29.99" },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Páginas web", item: URL },
              ],
            },
            faqJsonLd(FAQ),
          ],
        }}
      />
      <SiteHeader cta={{ href: REGISTER_SHOP, label: "Crear mi página" }} />

      <main className="overflow-x-clip">
        {/* Hero */}
        <section className="bg-[#f29200] text-[#201b51]">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:pt-20">
            <div className="pb-4 lg:pb-20">
              <h1 className="font-display text-5xl font-extrabold leading-[0.97] tracking-tight sm:text-6xl lg:text-7xl">
                Páginas web para negocios en Ecuador
              </h1>
              <p className="mt-6 max-w-lg text-lg font-medium text-[#201b51]/85">
                Elige una plantilla, pon tus textos y fotos, y publica con tu dominio. Tú la cambias cuando quieras, sin programar.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Link href={REGISTER_SHOP} className="rounded-xl bg-[#201b51] px-7 py-4 font-semibold text-white transition hover:bg-[#120f33]">
                  Crear mi página web
                </Link>
                <p className="text-sm font-semibold">
                  Desde $29.99 al mes
                  <span className="block font-normal">3 días gratis, sin tarjeta</span>
                </p>
              </div>
            </div>
            <div className="relative mx-auto flex h-[380px] w-full max-w-[460px] justify-center gap-5 overflow-hidden sm:h-[460px]">
              {SCREENS.map((s) => (
                <div
                  key={s.img}
                  className={`relative aspect-[390/844] h-fit w-[46%] shrink-0 overflow-hidden rounded-[2rem] border-[7px] border-[#0d0a26] bg-white shadow-2xl ${s.cls}`}
                >
                  <Image src={s.img} alt={s.alt} fill priority sizes="210px" className="object-cover object-top" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Funciones */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="max-w-3xl font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-5xl">
              Lo que tu página web necesita para traer clientes
            </h2>
            <ul className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <li key={f.title}>
                  <f.icon className="h-7 w-7 text-[#c97900]" aria-hidden />
                  <h3 className="mt-3 font-display text-xl font-bold text-[#201b51]">{f.title}</h3>
                  <p className="mt-1.5 text-slate-600">{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Por tipo de negocio */}
        <section className="bg-[#f4f1ec] py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="max-w-3xl font-display text-4xl font-extrabold leading-none tracking-tight text-[#201b51] sm:text-5xl">
              Qué poner en la web según tu negocio
            </h2>
            <dl className="mt-12 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
              {USES.map((u) => (
                <div key={u.title} className="border-t-2 border-[#201b51] pt-4">
                  <dt className="font-display text-xl font-bold text-[#201b51]">{u.title}</dt>
                  <dd className="mt-1.5 text-slate-600">{u.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-10 text-slate-700">
              ¿Tienes un restaurante? Te conviene más un <Link href="/menu-digital" className={link}>menú digital con pedidos</Link>.
              ¿Vendes productos? Mira cómo <Link href="/tienda-online" className={link}>crear tu tienda online</Link>.
            </p>
          </div>
        </section>

        {/* Precio */}
        <section className="bg-[#201b51] py-20 text-white sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <h2 className="font-display text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">
                Un precio mensual, sin pagar un proyecto por adelantado
              </h2>
              <p className="mt-5 max-w-lg text-lg text-white/75">
                Entre los proveedores que revisamos, una página sencilla por encargo cuesta entre $150 y $500. Te conviene si prefieres que
                otro la haga. Compara las opciones en{" "}
                <Link href="/blog/cuanto-cuesta-pagina-web-ecuador" className={`${link} text-white`}>
                  cuánto cuesta una página web en Ecuador
                </Link>
                .
              </p>
            </div>
            <div className="rounded-[2rem] bg-white p-9 text-[#201b51]">
              <p className="font-display text-2xl font-bold">Plan Pro</p>
              <p className="mt-3 font-display">
                <span className="text-6xl font-extrabold">$29.99</span>
                <span className="text-slate-500"> /mes</span>
              </p>
              <ul className="mt-6 space-y-3">
                {INCLUDES.map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Check className="h-5 w-5 shrink-0 text-[#c97900]" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
              <PrimaryCta href={REGISTER_SHOP} className="mt-8">
                Probar 3 días gratis
              </PrimaryCta>
            </div>
          </div>
        </section>

        {/* Preguntas */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="mb-8 font-display text-4xl font-extrabold tracking-tight text-[#201b51] sm:text-5xl">
              Preguntas sobre tu página web
            </h2>
            <FaqList items={FAQ} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
