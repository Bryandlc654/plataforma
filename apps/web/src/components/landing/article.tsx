import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { POST_LIST, type Post } from "@/lib/blog";
import { FaqList, JsonLd, PrimaryCta, SITE_URL, SiteFooter, SiteHeader, display, faqJsonLd, type FaqItem } from "./site";

const dateLabel = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function postMetadata(p: Post): Metadata {
  const url = `${SITE_URL}/blog/${p.slug}`;
  return {
    title: { absolute: `${p.seoTitle} | Klibix` },
    description: p.description,
    alternates: { canonical: url },
    openGraph: { type: "article", url, siteName: "Klibix", locale: "es_EC", title: p.title, description: p.description, publishedTime: p.published, modifiedTime: p.updated, images: [{ url: `${SITE_URL}${p.image}`, alt: p.imageAlt }] },
    twitter: { card: "summary_large_image", title: p.title, description: p.description },
  };
}

/** Enlace a una fuente externa: se abre aparte y no transmite autoridad. */
export function Source({ href, children }: { href: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="nofollow noopener noreferrer">{children}</a>;
}

/** Tabla con desplazamiento propio en el celular. La primera columna es el encabezado de cada fila. */
export function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="not-prose my-8 overflow-x-auto rounded-2xl ring-1 ring-slate-200">
      <table className="w-full min-w-[620px] border-collapse bg-white text-left text-[15px] text-slate-700">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-[#201b51] text-white">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-200 align-top">
              {r.map((c, k) => k === 0
                ? <th key={k} scope="row" className="px-4 py-3 font-semibold text-[#201b51]">{c}</th>
                : <td key={k} className="px-4 py-3">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Marco de las guías: migas, fecha, texto, preguntas, llamada final y guías relacionadas. */
export function Article({ post, lead, faq, cta, children }: {
  post: Post;
  lead: ReactNode;
  faq: FaqItem[];
  cta: { title: string; text: string; href: string; label: string };
  children: ReactNode;
}) {
  const url = `${SITE_URL}/blog/${post.slug}`;
  return (
    <div className={`${display.variable} bg-white text-slate-800`}>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BlogPosting", headline: post.title, description: post.description, image: `${SITE_URL}${post.image}`, inLanguage: "es-EC",
            datePublished: post.published, dateModified: post.updated, mainEntityOfPage: url,
            author: { "@type": "Organization", name: "Klibix", url: SITE_URL },
            publisher: { "@type": "Organization", name: "Klibix", logo: { "@type": "ImageObject", url: `${SITE_URL}/images/brand/klibix-logo.png` } },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
              { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
              { "@type": "ListItem", position: 3, name: post.title, item: url },
            ],
          },
          faqJsonLd(faq),
        ],
      }} />
      <SiteHeader />
      <main>
        <article className="mx-auto max-w-3xl px-4 pb-20 pt-12 sm:px-6">
          <nav aria-label="Migas" className="text-sm text-slate-500">
            <Link href="/" className="hover:underline">Inicio</Link> / <Link href="/blog" className="hover:underline">Blog</Link>
          </nav>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-[#201b51] sm:text-5xl">{post.title}</h1>
          <p className="mt-4 text-sm text-slate-500">Equipo de Klibix · Actualizado el <time dateTime={post.updated}>{dateLabel(post.updated)}</time></p>
          <div className="relative mt-8 aspect-[16/8] overflow-hidden rounded-3xl">
            <Image src={post.image} alt={post.imageAlt} fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
          </div>
          <div className="prose prose-lg prose-slate mt-10 max-w-none prose-headings:font-display prose-headings:tracking-tight prose-headings:text-[#201b51] prose-a:text-[#9a5b00]">
            <div className="text-xl leading-relaxed text-slate-700">{lead}</div>
            {children}
            <h2>Preguntas frecuentes</h2>
          </div>
          <div className="mt-6"><FaqList items={faq} /></div>
          <aside className="mt-14 rounded-3xl bg-[#201b51] p-8 text-white sm:p-10">
            <p className="font-display text-3xl font-extrabold leading-tight">{cta.title}</p>
            <p className="mt-3 text-white/75">{cta.text}</p>
            <PrimaryCta href={cta.href} className="mt-6">{cta.label}</PrimaryCta>
          </aside>
          <nav aria-label="Más guías" className="mt-14">
            <p className="font-display text-2xl font-bold text-[#201b51]">Sigue leyendo</p>
            <ul className="mt-4 space-y-3">
              {POST_LIST.filter((p) => p.slug !== post.slug).map((p) => (
                <li key={p.slug}><Link href={`/blog/${p.slug}`} className="font-semibold text-[#201b51] underline underline-offset-4">{p.title}</Link></li>
              ))}
            </ul>
          </nav>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
