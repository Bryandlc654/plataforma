import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { resolveApiBaseUrl } from "@/lib/api-config";

const PLATFORM_HOSTNAMES = ["localhost", "klibix.com", "127.0.0.1"];

// Sufijos de hosts donde vive la propia app de la plataforma (no son dominios
// de sitios de clientes).
const PLATFORM_HOST_SUFFIXES = [".klibix.com", ".run.app", ".vercel.app", ".onrender.com"];

// Subdominios reales de sitios (negocio.plataforma.com). Solo se activan si se define el dominio base.
const SITE_BASE_DOMAIN = (process.env.NEXT_PUBLIC_SITE_BASE_DOMAIN || "").trim().toLowerCase().replace(/^\.+|\.+$/g, "");
const RESERVED_SUBDOMAINS = ["www", "build", "app", "api", "admin", "mail", "dashboard"];

const protectedPaths = ["/dashboard", "/welcome"];
const authPaths = ["/login", "/register"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hostname = request.headers.get("host") || "";
  const cleanHost = hostname.split(":")[0];

  // Una sola versión de la web para Google: www.klibix.com -> klibix.com (permanente).
  if (cleanHost === "www.klibix.com") {
    return NextResponse.redirect(`https://klibix.com${pathname}${request.nextUrl.search}`, 308);
  }

  // Custom domain routing: serve the site mapped to this domain at ANY path.
  // Platform hosts (the app itself, subdomains of the platform) fall through to
  // the [subdomain] route so the correct site is served and tracked.
  let siteSubdomain: string | null = null;
  if (SITE_BASE_DOMAIN && cleanHost.endsWith(`.${SITE_BASE_DOMAIN}`)) {
    const label = cleanHost.slice(0, -(SITE_BASE_DOMAIN.length + 1));
    if (label && !label.includes(".") && !RESERVED_SUBDOMAINS.includes(label)) siteSubdomain = label;
  }

  const isPlatformHost =
    !siteSubdomain &&
    (PLATFORM_HOSTNAMES.includes(cleanHost) ||
      PLATFORM_HOST_SUFFIXES.some((suffix) => cleanHost.endsWith(suffix)));

  if (!isPlatformHost) {
    const apiBase = resolveApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);
    // Try the exact host first; if not found, retry with the "www." variant so that
    // apex domains (e.g. rodriplast.com) resolve to the site mapped to www.rodriplast.com.
    const hosts = siteSubdomain
      ? [siteSubdomain]
      : cleanHost.startsWith("www.")
        ? [cleanHost, cleanHost.slice(4)]
        : [cleanHost, `www.${cleanHost}`];
    try {
      for (const host of hosts) {
        let apiUrl = `${apiBase}/p/${host}`;
        if (pathname === "/robots.txt" || pathname === "/sitemap.xml") {
          apiUrl += pathname;
        } else if (pathname !== "/") {
          apiUrl += `?path=${encodeURIComponent(pathname)}`;
        }
        const res = await fetch(apiUrl, {
          headers: { "Accept": "text/html" },
        });
        const body = await res.text();
        const looksHtml = /^\s*(<!doctype|<html)/i.test(body);
        // Forward the site's own status page (404 / maintenance). Keep trying other
        // host variants when the API reports "site not found" (JSON) for this host.
        if (res.ok || looksHtml) {
          const contentType = pathname.endsWith(".xml")
            ? "application/xml; charset=utf-8"
            : pathname.endsWith(".txt")
              ? "text/plain; charset=utf-8"
              : "text/html; charset=utf-8";
          return new NextResponse(body, {
            status: res.status,
            headers: {
              "Content-Type": contentType,
              "Cache-Control": "no-store, no-cache, must-revalidate",
              "Access-Control-Allow-Origin": "*",
              "Access-Control-Allow-Methods": "GET, OPTIONS",
              "Access-Control-Allow-Headers": "Content-Type",
            },
          });
        }
      }
    } catch {}

    // No site is mapped to this custom domain: never show the platform app here
    return new NextResponse("Site not found", { status: 404 });
  }

  // Regular auth middleware for platform routes
  const token = request.cookies.get("auth_session")?.value;

  const isProtected = protectedPaths.some((p) => pathname.startsWith(p));
  const isAuthPath = authPaths.some((p) => pathname.startsWith(p));

  if (isProtected && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPath && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|api|favicon.ico|fonts|images|uploads).*)"],
};
