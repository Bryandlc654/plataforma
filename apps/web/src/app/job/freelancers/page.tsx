import type { Metadata } from "next";
import { SITE_URL } from "@/components/landing/site";
import { resolveApiBaseUrl } from "@/lib/api-config";
import type { JobDirectory } from "@/lib/job";
import { FreelancersDirectory } from "./directory";

const URL = `${SITE_URL}/job/freelancers`;
const TITLE = "Freelancers en Ecuador: encuentra y contrata | Klibix Job";
const DESCRIPTION =
  "Directorio de freelancers en Ecuador: diseño, desarrollo web, marketing, redacción y más. Compara perfiles, portafolios y tarifas por hora.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { type: "website", url: URL, siteName: "Klibix", locale: "es_EC", title: TITLE, description: DESCRIPTION },
};

async function fetchDirectory(): Promise<JobDirectory | null> {
  try {
    const res = await fetch(`${resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL)}/job/freelancers?page=1&limit=12`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as JobDirectory;
  } catch {
    return null;
  }
}

export default async function FreelancersPage() {
  return <FreelancersDirectory initial={await fetchDirectory()} />;
}
