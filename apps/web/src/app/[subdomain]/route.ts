import { NextResponse } from "next/server";
import { resolveApiBaseUrl } from "@/lib/api-config";
import { errorPageResponse } from "@/lib/error-html";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ subdomain: string }> }
) {
  const { subdomain } = await params;

  if (!subdomain || subdomain === "favicon.ico" || subdomain === "_next") {
    return errorPageResponse("not-found", { homeLink: true });
  }

  try {
    const apiBase = resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);
    
    // Call the public API endpoint that returns the full HTML string
    const res = await fetch(`${apiBase}/p/${subdomain}`, {
      cache: "no-store",
    });

    const html = await res.text();
    const looksHtml = /^\s*(<!doctype|<html)/i.test(html);

    // A non-OK HTML response is the site's own status page (404 / maintenance).
    // Anything else (JSON) is "site not found".
    if (!res.ok && !looksHtml) {
      // Un 5xx del API es una falla temporal: 503 para que los buscadores no lo den por borrado.
      if (res.status >= 500) return errorPageResponse("unavailable", { homeLink: true });
      return errorPageResponse("site-not-found", { homeLink: true });
    }

    // Return the exact raw HTML from the API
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
    // El API no respondió: no es que el sitio no exista.
    return errorPageResponse("unavailable", { homeLink: true });
  }
}
