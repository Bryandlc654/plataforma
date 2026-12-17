export interface SeoSiteLike {
  domain?: string | null;
  subdomain?: string | null;
}

export function publicBaseUrl(): string {
  const explicit =
    process.env.PUBLIC_SITE_URL ||
    process.env.PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL;
  // Igual que la API: en producción nunca se publica un enlace local.
  const base = explicit && (!/localhost/.test(explicit) || process.env.NODE_ENV !== "production")
    ? explicit.replace(/\/+$/, "")
    : "https://klibix.com";
  return base;
}

export function resolvePublicSiteUrl(site: SeoSiteLike): string {
  if (site?.domain) return `https://${site.domain}`;
  return `${publicBaseUrl()}/${site?.subdomain || ""}`;
}

export function normalizePublicPath(p: string): string {
  if (!p || p === "/") return "/";
  return `/${String(p).replace(/^\/+/, "").replace(/\/+$/, "")}`;
}

export function escapeHtml(value: string | null | undefined): string {
  // No vuelve a escapar entidades válidas: el contenido de los bloques ya llega saneado.
  return (value || "")
    .replace(/&(?!(?:#\d{1,7}|#x[0-9a-fA-F]{1,6}|[A-Za-z][A-Za-z0-9]{1,31});)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Campos del negocio que necesita `hasPaidPlan`. */
export const PAID_PLAN_SELECT = {
  plan: { select: { slug: true, price: true } },
  subscriptions: { where: { status: "active" }, select: { plan: { select: { slug: true, price: true } } } },
} as const;

type PlanLike = { slug: string; price: unknown } | null | undefined;

/** true si el negocio paga un plan: en prueba usa el plan "free". */
export function hasPaidPlan(tenant: { plan?: PlanLike; subscriptions?: Array<{ plan: PlanLike }> } | null | undefined): boolean {
  const paid = (p: PlanLike) => !!p && p.slug !== "free" && Number(p.price) > 0;
  return paid(tenant?.plan) || !!tenant?.subscriptions?.some((s) => paid(s.plan));
}

/**
 * Un sitio en prueba no se ofrece a Google hasta que el negocio pague, para no llenar klibix.com de páginas a medias.
 * Con dominio propio sí se indexa: es la web del cliente y no afecta a klibix.com.
 */
export function siteIndexable(site: SeoSiteLike, tenant: Parameters<typeof hasPaidPlan>[0]): boolean {
  return !!site.domain || hasPaidPlan(tenant);
}
