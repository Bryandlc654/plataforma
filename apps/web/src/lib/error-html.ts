/**
 * Páginas de error en HTML para los route handlers y el middleware que sirven los sitios de
 * los clientes (klibix.com/negocio, negocio.klibix.com y dominios propios). Ahí no aplica
 * app/not-found.tsx, así que antes se respondía texto plano en inglés.
 *
 * Es HTML autocontenido (sin JS ni recursos externos) para que funcione también en el
 * middleware y cuando el API no responde.
 */

type ErrorKind = "not-found" | "site-not-found" | "unavailable";

const COPY: Record<ErrorKind, { status: number; title: string; message: string }> = {
  "not-found": {
    status: 404,
    title: "No encontramos esta página",
    message: "Puede que el enlace esté mal escrito o que la página ya no exista.",
  },
  "site-not-found": {
    status: 404,
    title: "Este sitio no existe",
    message: "No hay ningún sitio publicado en esta dirección. Revisa el enlace con el negocio.",
  },
  unavailable: {
    status: 503,
    title: "Este sitio no está disponible en este momento",
    message: "Estamos teniendo un problema temporal. Vuelve a intentarlo en unos minutos.",
  },
};

function render(title: string, message: string, homeLink: boolean): string {
  const link = homeLink
    ? `<a href="/" style="display:inline-block;margin-top:24px;border-radius:12px;padding:12px 24px;background:#f29200;color:#201b51;font-weight:600;font-size:14px;text-decoration:none">Ir a Klibix</a>`
    : "";
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#fff;color:#1f1d3a;text-align:center">
<main style="max-width:440px">
<h1 style="font-size:26px;margin:0 0 12px">${title}</h1>
<p style="font-size:15px;line-height:1.6;color:#4b4968;margin:0">${message}</p>
${link}
</main>
</body>
</html>`;
}

/**
 * Respuesta de error en HTML. `homeLink` muestra un botón a klibix.com: úsalo solo en rutas
 * de klibix.com, no en el dominio propio de un cliente (ahí no debe aparecer la plataforma).
 */
export function errorPageResponse(kind: ErrorKind, { homeLink = false }: { homeLink?: boolean } = {}): Response {
  const { status, title, message } = COPY[kind];
  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
  };
  if (status === 503) headers["Retry-After"] = "60";
  return new Response(render(title, message, homeLink), { status, headers });
}
