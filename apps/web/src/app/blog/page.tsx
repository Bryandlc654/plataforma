import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd, SITE_URL, SiteFooter, SiteHeader, display } from "@/components/landing/site";
import { POST_LIST } from "@/lib/blog";

const URL = `${SITE_URL}/blog`;
const TITLE = "Guías para vender por internet en Ecuador | Klibix";
const DESCRIPTION =
  "Guías prácticas para negocios en Ecuador: cuánto cuesta una página web, cómo cobrar en línea y cómo hacer el menú digital de tu restaurante.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { type: "website", url: URL, siteName: "Klibix", locale: "es_EC", title: TITLE, description: DESCRIPTION },
};

export default function BlogPage() {
  return (
    <div className={`${display.variable} bg-[#f4f1ec] text-slate-800`}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Blog de Klibix",
          url: URL,
          inLanguage: "es-EC",
          blogPost: POST_LIST.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${URL}/${p.slug}`, datePublished: p.published })),
        }}
      />
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="max-w-3xl font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-[#201b51] sm:text-6xl">
          Guías para vender por internet en Ecuador
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-slate-600">Precios, pagos y pasos concretos para decidir con datos.</p>
        <ul className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {POST_LIST.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/blog/${p.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-[2rem] bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-xl"
              >
                <div className="relative aspect-[16/10]">
                  <Image src={p.image} alt={p.imageAlt} fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                </div>
                <div className="p-7">
                  <h2 className="font-display text-2xl font-bold leading-tight text-[#201b51] group-hover:underline">{p.title}</h2>
                  <p className="mt-3 text-slate-600">{p.description}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
