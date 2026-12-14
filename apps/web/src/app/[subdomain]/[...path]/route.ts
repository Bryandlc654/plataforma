import { NextResponse } from "next/server";
import { resolveApiBaseUrl } from "@/lib/api-config";
import { errorPageResponse } from "@/lib/error-html";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ subdomain: string; path: string[] }> }
) {
  const { subdomain, path } = await params;

  if (!subdomain || subdomain === "favicon.ico" || subdomain === "_next") {
    return errorPageResponse("not-found", { homeLink: true });
  }

  const apiBase = resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);
  const file = path[path.length - 1];

  if (file === "sitemap.xml" || file === "robots.txt") {
    try {
      const res = await fetch(`${apiBase}/p/${subdomain}/${file}`, {
        cache: "no-store",
      });
      if (!res.ok) return new NextResponse("Not Found", { status: 404 });
      const body = await res.text();
      return new NextResponse(body, {
        headers: {
          "Content-Type":
            file === "sitemap.xml"
              ? "application/xml; charset=utf-8"
              : "text/plain; charset=utf-8",
        },
      });
    } catch {
      return new NextResponse("Service Unavailable", { status: 503, headers: { "Retry-After": "60" } });
    }
  }

  // Secondary page of a published site
  const pagePath = `/${path.join("/")}`;
  try {
    const res = await fetch(
      `${apiBase}/p/${subdomain}?path=${encodeURIComponent(pagePath)}`,
      { cache: "no-store" }
    );
    const html = await res.text();
    const looksHtml = /^\s*(<!doctype|<html)/i.test(html);
    // A non-OK HTML response is the site's own status page (404 / maintenance).
    if (!res.ok && !looksHtml) {
      // Un 5xx del API es una falla temporal: 503 para que los buscadores no lo den por borrado.
      if (res.status >= 500) return errorPageResponse("unavailable", { homeLink: true });
      return errorPageResponse("not-found", { homeLink: true });
    }
    return new NextResponse(html, {
      status: res.status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  } catch {
    // El API no respondió: no es que la página no exista.
    return errorPageResponse("unavailable", { homeLink: true });
  }
}
