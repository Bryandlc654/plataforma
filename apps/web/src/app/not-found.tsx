import Link from "next/link";
import { PrimaryCta, SiteFooter, SiteHeader, display } from "@/components/landing/site";

export default function NotFound() {
  return (
    <div className={`${display.variable} bg-white text-[#201b51]`}>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-28 sm:px-6">
        <h1 className="font-display text-5xl font-extrabold tracking-tight">No encontramos esta página</h1>
        <p className="mt-4 text-lg text-slate-600">
          Puede que el enlace esté mal escrito. Mira nuestras <Link href="/blog" className="font-semibold underline">guías</Link> o vuelve al inicio.
        </p>
        <PrimaryCta href="/" className="mt-8">Ir al inicio</PrimaryCta>
      </main>
      <SiteFooter />
    </div>
  );
}
