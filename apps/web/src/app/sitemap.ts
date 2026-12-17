import type { MetadataRoute } from "next";
import { POST_LIST } from "@/lib/blog";
import { LEGAL_IS_DRAFT } from "@/lib/legal";

const BASE = "https://klibix.com";

// Solo aplica a klibix.com: los dominios de clientes los atiende el middleware con su propio sitemap.xml.
export default function sitemap(): MetadataRoute.Sitemap {
  const lastPost = POST_LIST.map((p) => p.updated).sort().at(-1);
  return [
    { url: BASE },
    { url: `${BASE}/paginas-web` },
    { url: `${BASE}/tienda-online` },
    { url: `${BASE}/menu-digital` },
    { url: `${BASE}/comparar/shopify-ecuador`, lastModified: "2026-12-17" },
    { url: `${BASE}/blog`, lastModified: lastPost },
    ...POST_LIST.map((p) => ({ url: `${BASE}/blog/${p.slug}`, lastModified: p.updated })),
    { url: `${BASE}/job/freelancers` },
    // Mientras los textos legales sean un borrador llevan noindex: no se anuncian.
    ...(LEGAL_IS_DRAFT ? [] : [{ url: `${BASE}/terminos` }, { url: `${BASE}/privacidad` }]),
  ];
}
