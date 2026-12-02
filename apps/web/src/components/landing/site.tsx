import Image from "next/image";
import Link from "next/link";
import { Bricolage_Grotesque } from "next/font/google";
import { ArrowRight, ChevronDown, Menu } from "lucide-react";
import { HeaderShell } from "./header-shell";

/** Piezas compartidas de las páginas públicas de klibix.com (inicio y landings de producto). */

export const SITE_URL = "https://klibix.com";
export const REGISTER_SHOP = "/register?product=shop";
export const REGISTER_FOOD = "/register?product=food";

/** Tipografía de titulares de las landings. Úsala con la clase `font-display`. */
export const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const NAV = [
  { href: "/tienda-online", label: "Tienda online" },
  { href: "/menu-digital", label: "Menú digital" },
  { href: "/#funciones", label: "Funciones" },
  { href: "/#precios", label: "Precios" },
  { href: "/#preguntas", label: "Preguntas" },
];

/**
 * Logotipo de Klibix. `dark` = versión azul para fondos claros; por defecto, la blanca para fondos oscuros.
 * (public/logo.png es el de Iceberg Agency, no el de Klibix.)
 */
export function Wordmark({ dark = false, className = "h-8" }: { dark?: boolean; className?: string }) {
  return dark ? (
    <Image src="/images/brand/klibix-logo.png" alt="Klibix" width={652} height={200} className={`w-auto ${className}`} />
  ) : (
    <Image src="/images/brand/klibix-logo-white.png" alt="Klibix" width={628} height={200} priority className={`w-auto ${className}`} />
  );
}

export function PrimaryCta({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#f29200] px-6 py-3.5 text-base font-semibold text-[#201b51] shadow-lg shadow-[#f29200]/25 transition hover:-translate-y-0.5 hover:bg-[#f7a41a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f29200] ${className}`}
    >
      {children}
      <ArrowRight className="h-4 w-4" aria-hidden />
    </Link>
  );
}

/** Cabecera fija. `cta` cambia el botón principal según la página (Shop o Food). */
export function SiteHeader({
  cta = { href: REGISTER_SHOP, label: "Prueba gratis" },
  transparent = false,
}: {
  cta?: { href: string; label: string };
  /** Flota transparente sobre el hero y se vuelve sólida al hacer scroll. */
  transparent?: boolean;
}) {
  return (
    <HeaderShell transparent={transparent}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Klibix, inicio">
          <Wordmark />
        </Link>
        <nav
          className="hidden items-center gap-7 text-sm font-medium text-white/80 lg:flex"
          aria-label="Principal"
        >
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="transition hover:text-white"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            className="hidden rounded-lg px-3 py-2 text-sm font-medium text-white/90 transition hover:text-white sm:inline-block"
          >
            Iniciar sesión
          </Link>
          <Link
            href={cta.href}
            className="rounded-lg bg-[#f29200] px-4 py-2 text-sm font-semibold text-[#201b51] transition hover:bg-[#f7a41a]"
          >
            {cta.label}
          </Link>
          {/* Menú móvil sin JavaScript */}
          <details className="group relative lg:hidden">
            <summary
              className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg text-white ring-1 ring-white/20 [&::-webkit-details-marker]:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </summary>
            <nav
              className="absolute right-0 top-12 w-56 rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-slate-200"
              aria-label="Menú móvil"
            >
              {[...NAV, { href: "/login", label: "Iniciar sesión" }].map(
                (n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#201b51] hover:bg-slate-100"
                  >
                    {n.label}
                  </Link>
                ),
              )}
            </nav>
          </details>
        </div>
      </div>
    </HeaderShell>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 text-sm text-slate-500 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <Wordmark dark />
          <p className="mt-3 max-w-sm">
            Páginas web, tiendas online y menús digitales para negocios que
            quieren vender en internet.
          </p>
        </div>
        <nav aria-label="Productos" className="space-y-2">
          <p className="font-semibold text-[#201b51]">Productos</p>
          <Link href="/tienda-online" className="block hover:text-[#201b51]">
            Crear tienda online
          </Link>
          <Link href="/menu-digital" className="block hover:text-[#201b51]">
            Menú digital para restaurantes
          </Link>
          <Link href="/" className="block hover:text-[#201b51]">
            Página web para negocios
          </Link>
        </nav>
        <nav aria-label="Cuenta" className="space-y-2">
          <p className="font-semibold text-[#201b51]">Cuenta</p>
          <Link href="/login" className="block hover:text-[#201b51]">
            Iniciar sesión
          </Link>
          <Link href={REGISTER_SHOP} className="block hover:text-[#201b51]">
            Crear cuenta
          </Link>
          <Link href="/#precios" className="block hover:text-[#201b51]">
            Precios
          </Link>
        </nav>
      </div>
      <p className="border-t border-slate-100 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Klibix
      </p>
    </footer>
  );
}

export type FaqItem = { q: string; a: string };

export function faqJsonLd(items: FaqItem[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function FaqList({
  items,
  tone = "light",
}: {
  items: FaqItem[];
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div
      className={`divide-y border-y ${dark ? "divide-white/15 border-white/15" : "divide-slate-200 border-slate-200"}`}
    >
      {items.map((f) => (
        <details key={f.q} className="group py-5">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between gap-4 text-left font-semibold [&::-webkit-details-marker]:hidden ${dark ? "text-white" : "text-[#201b51]"}`}
          >
            <h3>{f.q}</h3>
            <ChevronDown
              className={`h-5 w-5 shrink-0 transition group-open:rotate-180 ${dark ? "text-white/50" : "text-slate-400"}`}
              aria-hidden
            />
          </summary>
          <p
            className={`mt-3 leading-relaxed ${dark ? "text-white/70" : "text-slate-600"}`}
          >
            {f.a}
          </p>
        </details>
      ))}
    </div>
  );
}

/** Texto que gira en círculo (sello). El contenido debe medir ~ la circunferencia. */
export function SpinningBadge({
  text,
  size = 128,
  className = "",
  children,
}: {
  text: string;
  /** Lado en px. */
  size?: number;
  /** Posición y color (p. ej. "absolute bottom-0 left-4 text-[#201b51]"). */
  className?: string;
  children?: React.ReactNode;
}) {
  // id único por texto: una página puede tener varios sellos.
  const id = `badge-${Array.from(text)
    .reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
    .toString(36)}`;
  return (
    <div
      className={className}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <div className="relative h-full w-full">
        <svg
          viewBox="0 0 100 100"
          className="anim-spin-slow absolute inset-0 h-full w-full"
        >
          <defs>
            <path
              id={id}
              d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"
            />
          </defs>
          <text className="fill-current text-[9px] font-bold uppercase">
            <textPath href={`#${id}`} textLength={236} lengthAdjust="spacing">{text}</textPath>
          </text>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          {children}
        </div>
      </div>
    </div>
  );
}
