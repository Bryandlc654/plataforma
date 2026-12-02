import type { MetadataRoute } from "next";

// Solo aplica a klibix.com: los dominios de clientes los atiende el middleware con su propio robots.txt.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/welcome", "/api/", "/sandbox", "/templates"] },
    sitemap: "https://klibix.com/sitemap.xml",
  };
}
