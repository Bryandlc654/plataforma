import type { Metadata } from "next";
import { SITE_URL } from "@/components/landing/site";
import { resolveApiBaseUrl } from "@/lib/api-config";
import type { JobPublicProfile } from "@/lib/job";
import { FreelancerProfile } from "./profile";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };

/** "missing" = el perfil no existe; null = la API falló (se reintenta desde el navegador). */
async function fetchProfile(slug: string): Promise<JobPublicProfile | "missing" | null> {
  try {
    const res = await fetch(`${resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL)}/job/freelancers/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } });
    if (res.status === 404) return "missing";
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as JobPublicProfile;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await fetchProfile(slug);
  if (p === "missing") return { title: { absolute: "Perfil no encontrado | Klibix Job" }, robots: { index: false } };
  const url = `${SITE_URL}/job/f/${slug}`;
  if (!p) return { title: { absolute: "Perfil de freelancer | Klibix Job" }, alternates: { canonical: url } };
  const title = [p.displayName, p.headline].filter(Boolean).join(": ");
  const description = (p.bio || `Perfil, portafolio y tarifas de ${p.displayName} en Klibix Job.`).replace(/\s+/g, " ").slice(0, 155);
  return {
    title: { absolute: `${title} | Klibix Job` },
    description,
    alternates: { canonical: url },
    openGraph: { type: "profile", url, siteName: "Klibix", locale: "es_EC", title, description, images: p.avatarUrl ? [p.avatarUrl] : undefined },
  };
}

export default async function FreelancerPage({ params }: Props) {
  const { slug } = await params;
  const profile = await fetchProfile(slug);
  if (profile === "missing") notFound();
  return <FreelancerProfile slug={slug} initial={profile} />;
}
