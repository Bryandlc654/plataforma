import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark, display } from "@/components/landing/site";

export const metadata: Metadata = {
  title: "Página no encontrada",
  robots: { index: false, follow: false },
};

/** 404 de klibix.com, del panel y de los menús (/menu/[slug]) que no existen. */
export default function NotFound() {
  return (
    <main className={`${display.variable} flex min-h-screen flex-col items-center justify-center bg-white px-6 py-16 text-center text-[#1f1d3a]`}>
      <Link href="/" aria-label="Ir al inicio de Klibix">
        <Wordmark dark className="h-9" />
      </Link>
      <p className="mt-12 text-xs font-semibold uppercase tracking-[0.16em] text-[#f29200]">Error 404</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">No encontramos esta página</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#4b4968]">
        Puede que el enlace esté mal escrito o que la página ya no exista. Si buscabas una tienda o un menú, revisa la dirección con el negocio.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-[#f29200] px-6 py-3 text-sm font-semibold text-[#201b51] transition hover:bg-[#f7a41a]"
        >
          Ir al inicio
        </Link>
        <Link
          href="/dashboard"
          className="rounded-xl border border-[#dcdbe8] px-6 py-3 text-sm font-semibold text-[#1f1d3a] transition hover:bg-[#f6f5fb]"
        >
          Ir a mi panel
        </Link>
      </div>
    </main>
  );
}
