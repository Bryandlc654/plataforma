import { NextResponse } from "next/server";
import { resolveApiBaseUrl } from "@/lib/api-config";
import { notFoundResponse } from "@/lib/not-found-html";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ subdomain: string }> }
) {
  const { subdomain } = await params;

  if (!subdomain || subdomain === "favicon.ico" || subdomain === "_next") {
    return new NextResponse("Not Found", { status: 404 });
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
      return notFoundResponse();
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
  } catch (error) {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
