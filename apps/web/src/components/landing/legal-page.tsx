import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter, SiteHeader, display } from "@/components/landing/site";
import { LEGAL, LEGAL_IS_DRAFT } from "@/lib/legal";

/** Marco común de las páginas legales de Klibix: encabezado, índice y texto legible. */
export function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: ReactNode;
  sections: Array<{ id: string; title: string; body: ReactNode }>;
}) {
  return (
    <div className={`${display.variable} min-h-screen bg-white text-[#1f1d3a]`}>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-32 sm:px-6">
        {LEGAL_IS_DRAFT && (
          <p className="mb-8 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Borrador: faltan los datos de la empresa en <code>apps/web/src/lib/legal.ts</code>. No publiques esta página así.
          </p>
        )}
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f29200]">Legal</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-[#6b6985]">Última actualización: {LEGAL.updatedAt}</p>
        <div className="mt-8 space-y-4 text-[15px] leading-relaxed text-[#3d3b58]">{intro}</div>

        <nav aria-label="Contenido" className="mt-10 rounded-2xl bg-[#f6f5fb] p-5 text-sm">
          <p className="font-semibold text-[#1f1d3a]">Contenido</p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[#4b4968]">
            {sections.map((s) => (
              <li key={s.id}><a href={`#${s.id}`} className="hover:text-[#f29200]">{s.title}</a></li>
            ))}
          </ol>
        </nav>

        <div className="mt-12 space-y-12">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#1f1d3a]">{i + 1}. {s.title}</h2>
              <div className="legal-body mt-4 space-y-4 text-[15px] leading-relaxed text-[#3d3b58] [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-2 [&_strong]:text-[#1f1d3a]">{s.body}</div>
            </section>
          ))}
        </div>

        <p className="mt-16 border-t border-[#ecebf3] pt-6 text-sm text-[#6b6985]">
          ¿Preguntas? Escríbenos a <a href={`mailto:${LEGAL.email}`} className="font-semibold text-[#1f1d3a] underline">{LEGAL.email}</a>.
          Lee también nuestros <Link href="/terminos" className="underline">Términos y condiciones</Link> y la{" "}
          <Link href="/privacidad" className="underline">Política de privacidad</Link>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
