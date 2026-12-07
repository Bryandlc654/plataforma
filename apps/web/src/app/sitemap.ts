import type { MetadataRoute } from "next";

// Solo aplica a klibix.com: los dominios de clientes los atiende el middleware con su propio sitemap.xml.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://klibix.com", changeFrequency: "weekly", priority: 1 },
    { url: "https://klibix.com/tienda-online", changeFrequency: "monthly", priority: 0.9 },
    { url: "https://klibix.com/menu-digital", changeFrequency: "monthly", priority: 0.9 },
    { url: "https://klibix.com/register", changeFrequency: "monthly", priority: 0.6 },
    { url: "https://klibix.com/terminos", changeFrequency: "yearly", priority: 0.2 },
    { url: "https://klibix.com/privacidad", changeFrequency: "yearly", priority: 0.2 },
  ];
}
