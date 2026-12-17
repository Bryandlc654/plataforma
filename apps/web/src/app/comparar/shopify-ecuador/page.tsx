import type { Metadata } from "next";
import Link from "next/link";
import { DataTable, Source } from "@/components/landing/article";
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
 * Comparativa. Keyword: "shopify ecuador" (precios, planes, pagos, alternativas).
 * Datos de Shopify tomados de shopify.com/es/pricing y help.shopify.com el 17/12/2026: revisarlos cada trimestre.
 */

const URL = `${SITE_URL}/comparar/shopify-ecuador`;
const TITLE = "Shopify en Ecuador: precios, pagos y alternativa | Klibix";
const DESCRIPTION =
  "Cuánto cuesta Shopify en Ecuador, por qué suma un 2% por venta y cuándo conviene Shopify o Klibix, con un ejemplo en dólares.";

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
    images: [{ url: `${SITE_URL}/images/landing/tienda-ropa.jpg`, alt: "Tienda de ropa" }],
  },
};

const FAQ: FaqItem[] = [
  {
    q: "¿Shopify funciona en Ecuador?",
    a: "Sí, puedes abrir una tienda. Lo que no está disponible es Shopify Payments, su sistema de cobro propio, así que necesitas un proveedor de pagos externo.",
  },
  {
    q: "¿Cuánto cuesta Shopify en Ecuador?",
    a: "El plan Basic aparece en $25 al mes, o $19 al mes con pago anual. Al usar un proveedor de pagos externo se suma un 2% por venta, además de la comisión del proveedor.",
  },
  {
    q: "¿Klibix cobra comisión por venta?",
    a: "No. Pagas $29.99 al mes en el plan Pro y, aparte, la comisión de Payphone o PayPal.",
  },
  {
    q: "¿Puedo pasar mi tienda de Shopify a Klibix?",
    a: "Puedes crear la tienda en Klibix, cargar tus productos y luego conectar tu dominio. Hazlo con la tienda actual todavía activa, para no dejar de vender.",
  },
];

export default function ShopifyEcuadorPage() {
  return (
    <div className={`${display.variable} bg-white text-slate-800`}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
                { "@type": "ListItem", position: 2, name: "Klibix o Shopify en Ecuador", item: URL },
              ],
            },
            faqJsonLd(FAQ),
          ],
        }}
      />
      <SiteHeader cta={{ href: REGISTER_SHOP, label: "Crear mi tienda" }} />
      <main>
        <section className="bg-[#201b51] text-white">
          <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
            <h1 className="font-display text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
              Shopify en Ecuador: cuánto cuesta y cuándo conviene Klibix
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-white/80">
              Shopify tiene una mensualidad menor, pero en Ecuador suma un 2% por venta porque su sistema de cobro no está disponible. Si
              vendes más de unos $250 al mes, Klibix Pro cuesta menos que Shopify Basic con pago mensual.
            </p>
            <PrimaryCta href={REGISTER_SHOP} className="mt-8">
              Probar Klibix gratis
            </PrimaryCta>
            <p className="mt-4 text-sm text-white/60">
              Esta comparativa la escribe Klibix. Precios de Shopify consultados el 17 de diciembre de 2026.
            </p>
          </div>
        </section>

        <div className="prose prose-lg prose-slate mx-auto max-w-5xl px-4 py-16 prose-headings:font-display prose-headings:tracking-tight prose-headings:text-[#201b51] prose-a:text-[#9a5b00] sm:px-6">
          <h2>Comparación de planes de entrada</h2>
          <DataTable
            caption="Klibix Pro frente a Shopify Basic en Ecuador"
            head={["Qué comparar", "Klibix Pro", "Shopify Basic"]}
            rows={[
              ["Precio", "$29.99 al mes", "$25 al mes, o $19 al mes con pago anual"],
              ["Comisión de la plataforma", "Ninguna", "2% por venta con un proveedor de pagos externo"],
              ["Cobro con tarjeta en Ecuador", "Payphone y PayPal integrados", "Con un proveedor externo; Shopify Payments no está en Ecuador"],
              ["Prueba", "3 días gratis, sin tarjeta", "3 días gratis y luego $1 al mes por 3 meses"],
              ["Aplicaciones de terceros", "No tiene tienda de aplicaciones", "Catálogo muy amplio, con opciones de pago"],
            ]}
          />
          <p>
            Fuentes: <Source href="https://www.shopify.com/es/pricing">precios de Shopify</Source> y{" "}
            <Source href="https://help.shopify.com/en/manual/payments/shopify-payments/supported-countries">países con Shopify Payments</Source>.
          </p>

          <h2>Cuánto pagarías según lo que vendes</h2>
          <p>Costo mensual sin contar la comisión de la pasarela, que pagas en las dos plataformas:</p>
          <DataTable
            caption="Costo mensual según las ventas"
            head={["Ventas al mes", "Klibix Pro", "Shopify Basic mensual", "Shopify Basic anual"]}
            rows={[
              ["$200", "$29.99", "$29.00", "$23.00"],
              ["$500", "$29.99", "$35.00", "$29.00"],
              ["$1,000", "$29.99", "$45.00", "$39.00"],
              ["$3,000", "$29.99", "$85.00", "$79.00"],
            ]}
          />
          <p>
            Con pago mensual, los costos se igualan cerca de los $250 de ventas. Con el pago anual de Shopify, cerca de los $550. Por debajo
            de esas cifras, Shopify cuesta menos.
          </p>

          <h2>Cuándo conviene Shopify</h2>
          <ul>
            <li>Necesitas integraciones muy específicas que ya existen en su tienda de aplicaciones.</li>
            <li>Vendes en varios países, con monedas e idiomas distintos.</li>
            <li>Ya tienes un equipo o una agencia que trabaja con Shopify.</li>
          </ul>

          <h2>Cuándo conviene Klibix</h2>
          <ul>
            <li>Vendes sobre todo en Ecuador y quieres cobrar con Payphone sin pagar un porcentaje adicional a la plataforma.</li>
            <li>Prefieres una mensualidad fija que no suba con tus ventas.</li>
            <li>
              Además de la tienda necesitas una <Link href="/paginas-web">página web</Link> para otra marca: el plan Pro incluye hasta 3
              sitios.
            </li>
          </ul>
          <p>
            Si aún estás eligiendo cómo cobrar, lee la guía de{" "}
            <Link href="/blog/pasarelas-de-pago-ecuador">pasarelas de pago en Ecuador</Link>. Para ver todo lo que incluye la tienda, entra a{" "}
            <Link href="/tienda-online">crear tienda online</Link>.
          </p>

          <h2>Preguntas frecuentes</h2>
          <div className="not-prose">
            <FaqList items={FAQ} />
          </div>
          <p className="text-sm text-slate-500">Shopify es una marca de Shopify Inc. Klibix no está afiliada a Shopify.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
