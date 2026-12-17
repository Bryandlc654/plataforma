import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Anton, Bricolage_Grotesque, Nunito, Permanent_Marker, Playfair_Display, Poppins } from "next/font/google";
import { resolveApiBaseUrl } from "@/lib/api-config";
import { MenuApp, type PublicMenu } from "./menu-app";

// Tipografías de las plantillas (Urbano/Galería, Bistró, Café y Smash).
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-bricolage" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["500", "600", "700"], style: ["normal", "italic"], variable: "--font-playfair" });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-nunito" });
// Plantilla Smash: titulares gruesos, acentos a mano y texto redondo.
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton" });
const permanentMarker = Permanent_Marker({ subsets: ["latin"], weight: "400", variable: "--font-marker" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins" });

async function fetchMenu(slug: string): Promise<(PublicMenu & { indexable?: boolean }) | null> {
  const apiBase = resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);
  try {
    const res = await fetch(`${apiBase}/food/public/${encodeURIComponent(slug)}`, { next: { revalidate: 30 } });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as PublicMenu & { indexable?: boolean };
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const menu = await fetchMenu(slug);
  if (!menu) return { title: { absolute: "Menú no encontrado" } };
  const r = menu.restaurant;
  const description = r.tagline || r.description || `Mira el menú de ${r.name} y haz tu pedido en línea.`;
  return {
    title: { absolute: `${r.name} · Menú` },
    description,
    alternates: { canonical: `https://klibix.com/menu/${slug}` },
    // Los menús en prueba no se indexan hasta que el restaurante pague su plan.
    ...(menu.indexable === false ? { robots: { index: false, follow: true } } : {}),
    icons: r.logoUrl ? { icon: r.logoUrl } : undefined,
    openGraph: { title: `${r.name} · Menú`, description, images: r.coverUrl || r.logoUrl ? [r.coverUrl || r.logoUrl!] : undefined },
  };
}

export default async function MenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const menu = await fetchMenu(slug);
  if (!menu) notFound();
  return (
    <div className={`${bricolage.variable} ${playfair.variable} ${nunito.variable} ${anton.variable} ${permanentMarker.variable} ${poppins.variable}`}>
      <MenuApp slug={slug} initial={menu} />
    </div>
  );
}
