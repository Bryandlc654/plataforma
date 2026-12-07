/* E2E de módulos: reservas, sorteos, bio links, blog, pop-ups, SEO, WhatsApp,
 * reseñas, envíos, panel, planes, auditoría, base de conocimientos y admin.
 * Uso: node qa-modules-e2e.js
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const BASE = process.env.API_URL || "http://127.0.0.1:3001/api/v1";
const ADMIN = { email: "admin@plataforma.com", password: "Admin123!" };
const PASSWORD = "QaMod123!";
const TS = Date.now();
const OWNER_EMAIL = `qa-mod-${TS}@example.com`;

let pass = 0;
let fail = 0;
const failures = [];

const green = (t) => `\x1b[32m✓\x1b[0m ${t}`;
const red = (t) => `\x1b[31m✗\x1b[0m ${t}`;
const yellow = (t) => `\x1b[33m⚠\x1b[0m ${t}`;
const cyan = (t) => `\x1b[36m─── ${t}\x1b[0m`;

function check(name, condition, detail) {
  if (condition) {
    pass += 1;
    console.log(green(name));
  } else {
    fail += 1;
    failures.push(name + (detail ? ` (${detail})` : ""));
    console.log(red(name + (detail ? ` (${detail})` : "")));
  }
  return condition;
}

function must(condition, message) {
  if (!condition) throw new Error("SETUP: " + message);
}

const unwrap = (value) => value?.data ?? value;

async function req(method, path, { token, tenantId, body, raw } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (tenantId) headers["X-Tenant-Id"] = tenantId;
  let payload;
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  const text = await res.text();
  if (raw) return { status: res.status, text };
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, text };
}

async function login(email, password) {
  const res = await req("POST", "/auth/login", { body: { email, password } });
  return { ...res, payload: unwrap(res.data) };
}

async function register(email, product) {
  const start = await req("POST", "/auth/start", { body: { email, product } });
  must(start.status === 200, `auth/start: HTTP ${start.status} ${start.text.slice(0, 200)}`);
  const verification = await prisma.emailVerification.findFirst({ where: { email }, orderBy: { createdAt: "desc" } });
  must(verification?.code, "sin código de verificación");
  const verify = await req("POST", "/auth/verify-email", { body: { email, code: verification.code } });
  must(verify.status === 200, `verify-email: HTTP ${verify.status}`);
  const payload = unwrap(verify.data);
  must(payload?.accessToken && payload?.tenants?.[0]?.id, "payload incompleto");
  const tenantId = payload.tenants[0].id;
  const set = await req("POST", "/auth/set-password", { token: payload.accessToken, tenantId, body: { password: PASSWORD } });
  must(set.status === 200, `set-password: HTTP ${set.status}`);
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { slug: true } });
  return { token: payload.accessToken, tenantId, userId: payload.user.id, slug: tenant?.slug };
}

let owner = null;
let adminToken = null;
let siteId = null;
let subdomain = null;
let kbArticleId = null;
let freePlanId = null;

async function main() {
  console.log(cyan("Klibix Módulos E2E"));
  console.log(`API: ${BASE}`);

  const adminLogin = await login(ADMIN.email, ADMIN.password);
  adminToken = adminLogin.payload?.accessToken;
  check("Login del administrador", adminLogin.status === 200 && !!adminToken, `HTTP ${adminLogin.status}`);
  if (!adminToken) throw new Error("Sin token admin");

  owner = await register(OWNER_EMAIL, "shop");
  check("Registro de la cuenta de prueba", !!owner.token && !!owner.tenantId);

  // ─── SITIO BASE ─────────────────────────────────────────────────────────
  console.log(cyan("Sitio base para blog, pop-ups y SEO"));
  const templates = await req("GET", "/templates", { token: owner.token, tenantId: owner.tenantId });
  const templateId = (unwrap(templates.data) || [])[0]?.id;
  must(templateId, "no hay plantillas disponibles");

  subdomain = `qa-mod-${TS}`;
  const siteRes = await req("POST", "/sites", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { name: `Sitio Módulos ${TS}`, subdomain, templateId },
  });
  const site = unwrap(siteRes.data);
  siteId = site?.id;
  check("Crear sitio", (siteRes.status === 201 || siteRes.status === 200) && !!siteId, `HTTP ${siteRes.status} ${siteRes.text.slice(0, 160)}`);
  must(siteId, "sin siteId");

  const pagesRes = await req("GET", `/sites/${siteId}/pages`, { token: owner.token, tenantId: owner.tenantId });
  const pages = unwrap(pagesRes.data) || [];
  if (!pages.length) {
    await req("POST", `/sites/${siteId}/pages`, {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { name: "Inicio QA", slug: `inicio-${TS}`, path: "/" },
    });
  }
  const publish = await req("POST", `/sites/${siteId}/publish`, { token: owner.token, tenantId: owner.tenantId });
  check("Publicar sitio", publish.status === 200 || publish.status === 201, `HTTP ${publish.status}`);

  // ─── PRODUCTOS Y ENVÍOS ─────────────────────────────────────────────────
  console.log(cyan("Productos y configuración de envíos"));
  const product = await req("POST", "/products", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { name: `Producto Módulos ${TS}`, price: 20, stock: 4, isActive: true },
  });
  const createdProduct = unwrap(product.data);
  check("Crear producto", (product.status === 201 || product.status === 200) && !!createdProduct?.id, `HTTP ${product.status}`);

  if (createdProduct?.id) {
    const updateProduct = await req("PUT", `/products/${createdProduct.id}`, {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { price: 30, stock: 2 },
    });
    const updated = unwrap(updateProduct.data);
    check("Actualizar precio y stock", updateProduct.status === 200 && Number(updated?.price) === 30 && Number(updated?.stock) === 2, `HTTP ${updateProduct.status}`);

    const deleteProduct = await req("DELETE", `/products/${createdProduct.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("Eliminar producto", deleteProduct.status === 200, `HTTP ${deleteProduct.status}`);
    const gone = await req("GET", `/products/${createdProduct.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("El producto eliminado ya no existe", gone.status === 404, `HTTP ${gone.status}`);
  }

  const shippingGet = await req("GET", "/shipping/config", { token: owner.token, tenantId: owner.tenantId });
  check("Leer configuración de envíos", shippingGet.status === 200);

  const shippingPut = await req("PUT", "/shipping/config", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: {
      delivery: { enabled: true, fee: 2.5, freeFrom: 50, zones: [{ id: "norte", name: "Norte", fee: 3.5 }] },
      pickup: { enabled: true, address: "Local QA, Quito", instructions: "Mostrar cédula" },
    },
  });
  const shippingData = unwrap(shippingPut.data);
  check("Guardar zonas y retiro", shippingPut.status === 200 && shippingData?.delivery?.zones?.[0]?.name === "Norte" && shippingData?.pickup?.enabled === true, `HTTP ${shippingPut.status}`);

  const shippingBad = await req("PUT", "/shipping/config", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { delivery: { enabled: false }, pickup: { enabled: false } },
  });
  check("Exigir al menos una forma de entrega", shippingBad.status === 400, `HTTP ${shippingBad.status}`);

  const shippingPickupNoAddress = await req("PUT", "/shipping/config", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { delivery: { enabled: false }, pickup: { enabled: true, address: "" } },
  });
  check("Exigir dirección de retiro", shippingPickupNoAddress.status === 400, `HTTP ${shippingPickupNoAddress.status}`);

  // ─── RESERVAS ───────────────────────────────────────────────────────────
  console.log(cyan("Reservas: servicios, disponibilidad y citas"));
  const serviceRes = await req("POST", "/bookings/services", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { name: "Consulta QA", description: "Servicio de prueba", duration: 30, price: 25, color: "#2563EB", isActive: true },
  });
  const service = unwrap(serviceRes.data);
  check("Crear servicio reservable", (serviceRes.status === 201 || serviceRes.status === 200) && !!service?.id, `HTTP ${serviceRes.status}`);

  if (service?.id) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const availability = await req("GET", `/bookings/availability/${service.id}?date=${tomorrow}`, { token: owner.token, tenantId: owner.tenantId });
    const av = unwrap(availability.data);
    const slot = (av?.slots || []).find((s) => s.available);
    check("Consultar disponibilidad", availability.status === 200 && Array.isArray(av?.slots) && !!slot, `HTTP ${availability.status}`);

    if (slot) {
      const bookingRes = await req("POST", "/bookings", {
        token: owner.token,
        tenantId: owner.tenantId,
        body: {
          serviceId: service.id,
          customerName: "Cliente Reserva QA",
          customerEmail: "reserva-qa@example.com",
          customerPhone: "0991111111",
          startTime: slot.time,
        },
      });
      const booking = unwrap(bookingRes.data);
      check("Crear reserva", (bookingRes.status === 201 || bookingRes.status === 200) && !!booking?.id, `HTTP ${bookingRes.status} ${bookingRes.text.slice(0, 160)}`);

      if (booking?.id) {
        const conflict = await req("POST", "/bookings", {
          token: owner.token,
          tenantId: owner.tenantId,
          body: { serviceId: service.id, customerName: "Otro QA", startTime: slot.time },
        });
        check("Reserva en horario ocupado se rechaza", conflict.status === 400, `HTTP ${conflict.status}`);

        const after = await req("GET", `/bookings/availability/${service.id}?date=${tomorrow}`, { token: owner.token, tenantId: owner.tenantId });
        const slotAfter = (unwrap(after.data)?.slots || []).find((s) => s.time === slot.time);
        check("El horario queda marcado como ocupado", !!slotAfter && slotAfter.available === false);

        const confirm = await req("PUT", `/bookings/${booking.id}/status`, { token: owner.token, tenantId: owner.tenantId, body: { status: "confirmed" } });
        check("Confirmar reserva", confirm.status === 200 && unwrap(confirm.data)?.status === "confirmed");

        const listConfirmed = await req("GET", "/bookings?status=confirmed", { token: owner.token, tenantId: owner.tenantId });
        const confirmedList = unwrap(listConfirmed.data) || [];
        check("Listar reservas confirmadas", listConfirmed.status === 200 && confirmedList.some((b) => b.id === booking.id));

        const cancel = await req("PUT", `/bookings/${booking.id}/status`, { token: owner.token, tenantId: owner.tenantId, body: { status: "cancelled" } });
        check("Cancelar reserva", cancel.status === 200);
        const afterCancel = await req("GET", `/bookings/availability/${service.id}?date=${tomorrow}`, { token: owner.token, tenantId: owner.tenantId });
        const slotFree = (unwrap(afterCancel.data)?.slots || []).find((s) => s.time === slot.time);
        check("El horario se libera al cancelar", !!slotFree && slotFree.available === true);
      }
    }

    const updateService = await req("PUT", `/bookings/services/${service.id}`, { token: owner.token, tenantId: owner.tenantId, body: { price: 30 } });
    check("Actualizar servicio reservable", updateService.status === 200 && Number(unwrap(updateService.data)?.price) === 30);
    const deleteService = await req("DELETE", `/bookings/services/${service.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("Eliminar servicio reservable", deleteService.status === 200);
  }

  // ─── SORTEOS ────────────────────────────────────────────────────────────
  console.log(cyan("Sorteos: campos, participación y ganadores"));
  const sorteoSlug = `sorteo-qa-${TS}`;
  const sorteoRes = await req("POST", "/sorteos", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: {
      title: "Sorteo QA",
      slug: sorteoSlug,
      description: "Sorteo de prueba",
      fields: [{ name: "nombre", label: "Nombre", required: true }, { name: "email", label: "Email", required: false }],
    },
  });
  const sorteo = unwrap(sorteoRes.data);
  check("Crear sorteo", (sorteoRes.status === 201 || sorteoRes.status === 200) && !!sorteo?.id, `HTTP ${sorteoRes.status} ${sorteoRes.text.slice(0, 160)}`);

  if (sorteo?.id) {
    const duplicate = await req("POST", "/sorteos", {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { title: "Otro", slug: sorteoSlug, fields: [{ name: "nombre", label: "Nombre", required: true }] },
    });
    check("Slug de sorteo duplicado se rechaza", duplicate.status === 400, `HTTP ${duplicate.status}`);

    const publicSorteo = await req("GET", `/sorteos/public/${owner.tenantId}/${sorteoSlug}`);
    check("Sorteo público disponible", publicSorteo.status === 200 && unwrap(publicSorteo.data)?.available === true);

    const missing = await req("POST", `/sorteos/public/${owner.tenantId}/${sorteoSlug}/participate`, { body: { email: "sin-nombre@example.com" } });
    check("Participación sin campo obligatorio se rechaza", missing.status === 400, `HTTP ${missing.status}`);

    const participate = await req("POST", `/sorteos/public/${owner.tenantId}/${sorteoSlug}/participate`, {
      body: { nombre: "Ana QA", email: `ana-${TS}@example.com` },
    });
    const participant = unwrap(participate.data);
    check("Registrar participación", (participate.status === 201 || participate.status === 200) && !!participant?.id, `HTTP ${participate.status}`);

    const participants = await req("GET", `/sorteos/${sorteo.id}/participants`, { token: owner.token, tenantId: owner.tenantId });
    const participantPage = unwrap(participants.data);
    check("Listar participantes", participants.status === 200 && participantPage?.total >= 1);

    if (participant?.id) {
      const removeParticipant = await req("DELETE", `/sorteos/${sorteo.id}/participants/${participant.id}`, { token: owner.token, tenantId: owner.tenantId });
      check("Quitar participante", removeParticipant.status === 200);
    }

    const updateSorteo = await req("PUT", `/sorteos/${sorteo.id}`, {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { title: "Sorteo QA actualizado", isActive: false },
    });
    check("Actualizar sorteo", updateSorteo.status === 200 && unwrap(updateSorteo.data)?.title === "Sorteo QA actualizado");
    const publicInactive = await req("GET", `/sorteos/public/${owner.tenantId}/${sorteoSlug}`);
    check("Sorteo inactivo no aparece en público", publicInactive.status === 404, `HTTP ${publicInactive.status}`);
  }

  // ─── BIO LINKS ──────────────────────────────────────────────────────────
  console.log(cyan("Bio links"));
  const linkSlug = `bio-qa-${TS}`;
  const linkRes = await req("POST", "/linktrees", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { title: "Bio QA", slug: linkSlug, description: "Prueba", links: [{ label: "Web", url: "https://example.com" }], isActive: true },
  });
  const linktree = unwrap(linkRes.data);
  check("Crear bio link", (linkRes.status === 201 || linkRes.status === 200) && !!linktree?.id, `HTTP ${linkRes.status}`);

  if (linktree?.id) {
    const dup = await req("POST", "/linktrees", { token: owner.token, tenantId: owner.tenantId, body: { title: "Otra", slug: linkSlug } });
    check("Slug de bio link duplicado se rechaza", dup.status === 400, `HTTP ${dup.status}`);

    const updateLink = await req("PUT", `/linktrees/${linktree.id}`, {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { title: "Bio QA editada", links: [{ label: "Instagram", url: "https://instagram.com" }] },
    });
    check("Actualizar bio link", updateLink.status === 200 && unwrap(updateLink.data)?.title === "Bio QA editada");

    const listLinks = await req("GET", "/linktrees", { token: owner.token, tenantId: owner.tenantId });
    check("Listar bio links", listLinks.status === 200 && (unwrap(listLinks.data)?.items || []).some((l) => l.id === linktree.id));

    const deleteLink = await req("DELETE", `/linktrees/${linktree.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("Eliminar bio link", deleteLink.status === 200);
  }

  // ─── BLOG ───────────────────────────────────────────────────────────────
  console.log(cyan("Blog: configuración y artículos"));
  const blogSettings = await req("PUT", `/blog/sites/${siteId}/settings`, {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { enabled: true, title: "Blog QA", slug: "blog" },
  });
  check("Activar blog del sitio", blogSettings.status === 200 && unwrap(blogSettings.data)?.enabled === true);

  const readBlogSettings = await req("GET", `/blog/sites/${siteId}/settings`, { token: owner.token, tenantId: owner.tenantId });
  check("Leer configuración del blog", readBlogSettings.status === 200 && unwrap(readBlogSettings.data)?.slug === "blog");

  const articleSlug = `articulo-qa-${TS}`;
  const articleRes = await req("POST", `/blog/sites/${siteId}/articles`, {
    token: owner.token,
    tenantId: owner.tenantId,
    body: {
      title: "Artículo QA",
      slug: articleSlug,
      excerpt: "Resumen de prueba",
      content: "<p>Contenido de prueba del artículo.</p>",
      tags: ["qa", "e2e"],
      isPublished: false,
    },
  });
  const article = unwrap(articleRes.data);
  check("Crear artículo en borrador", (articleRes.status === 201 || articleRes.status === 200) && article?.isPublished === false, `HTTP ${articleRes.status}`);

  if (article?.id) {
    const dupArticle = await req("POST", `/blog/sites/${siteId}/articles`, {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { title: "Otro artículo", slug: articleSlug },
    });
    check("Slug de artículo duplicado se rechaza", dupArticle.status === 400, `HTTP ${dupArticle.status}`);

    const drafts = await req("GET", `/blog/sites/${siteId}/articles?status=draft`, { token: owner.token, tenantId: owner.tenantId });
    check("Listar artículos en borrador", drafts.status === 200 && (unwrap(drafts.data)?.items || []).some((a) => a.id === article.id));

    const publishArticle = await req("PUT", `/blog/sites/${siteId}/articles/${article.id}`, {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { isPublished: true },
    });
    check("Publicar artículo", publishArticle.status === 200 && unwrap(publishArticle.data)?.isPublished === true);

    const publishedList = await req("GET", `/blog/sites/${siteId}/articles?status=published`, { token: owner.token, tenantId: owner.tenantId });
    check("Listar artículos publicados", publishedList.status === 200 && (unwrap(publishedList.data)?.items || []).some((a) => a.id === article.id));

    const readArticle = await req("GET", `/blog/sites/${siteId}/articles/${article.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("Leer artículo", readArticle.status === 200 && unwrap(readArticle.data)?.slug === articleSlug);

    const deleteArticle = await req("DELETE", `/blog/sites/${siteId}/articles/${article.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("Eliminar artículo", deleteArticle.status === 200);
  }

  // ─── POP-UPS ────────────────────────────────────────────────────────────
  console.log(cyan("Pop-ups del sitio"));
  const popupRes = await req("POST", `/popups/sites/${siteId}`, {
    token: owner.token,
    tenantId: owner.tenantId,
    body: {
      name: "Popup QA",
      enabled: true,
      template: "modal-center",
      trigger: { type: "time", delaySeconds: 3 },
      content: { title: "Hola QA", description: "Prueba", buttonText: "Ir", buttonUrl: "https://example.com" },
      pages: ["*"],
    },
  });
  const popup = unwrap(popupRes.data);
  check("Crear pop-up", (popupRes.status === 201 || popupRes.status === 200) && !!popup?.id, `HTTP ${popupRes.status}`);

  if (popup?.id) {
    const listPopups = await req("GET", `/popups/sites/${siteId}`, { token: owner.token, tenantId: owner.tenantId });
    check("Listar pop-ups", listPopups.status === 200 && (unwrap(listPopups.data)?.items || []).some((p) => p.id === popup.id));

    const updatePopup = await req("PUT", `/popups/sites/${siteId}/${popup.id}`, {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { enabled: false, content: { title: "Hola QA editado" } },
    });
    check("Actualizar pop-up", updatePopup.status === 200 && unwrap(updatePopup.data)?.enabled === false);

    const deletePopup = await req("DELETE", `/popups/sites/${siteId}/${popup.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("Eliminar pop-up", deletePopup.status === 200 && unwrap(deletePopup.data)?.ok === true);

    const deleteAgain = await req("DELETE", `/popups/sites/${siteId}/${popup.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("Eliminar pop-up inexistente da 404", deleteAgain.status === 404, `HTTP ${deleteAgain.status}`);
  }

  // ─── SEO ────────────────────────────────────────────────────────────────
  console.log(cyan("SEO del sitio"));
  const seoGet = await req("GET", `/seo/sites/${siteId}/meta`, { token: owner.token, tenantId: owner.tenantId });
  check("Leer metadatos SEO", seoGet.status === 200 && !!unwrap(seoGet.data)?.global);

  const seoPut = await req("PUT", `/seo/sites/${siteId}`, {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { seoTitle: "QA SEO Título", seoDesc: "Descripción SEO de prueba", ogImage: "https://example.com/og.png" },
  });
  check("Guardar metadatos SEO", seoPut.status === 200 && unwrap(seoPut.data)?.seoTitle === "QA SEO Título");

  const seoAfter = await req("GET", `/seo/sites/${siteId}/meta`, { token: owner.token, tenantId: owner.tenantId });
  check("Los metadatos SEO persisten", unwrap(seoAfter.data)?.global?.title === "QA SEO Título");

  const sitemap = await req("GET", `/seo/sitemap/${siteId}`, { raw: true });
  check("Sitemap SEO público", sitemap.status === 200 && sitemap.text.includes("<urlset") && sitemap.text.includes(subdomain), `HTTP ${sitemap.status}`);

  const robots = await req("GET", `/seo/robots/${siteId}`, { raw: true });
  check("Robots SEO público", robots.status === 200 && robots.text.includes("Sitemap:"), `HTTP ${robots.status}`);

  // ─── WHATSAPP ───────────────────────────────────────────────────────────
  console.log(cyan("WhatsApp"));
  const waGet = await req("GET", "/whatsapp/settings", { token: owner.token, tenantId: owner.tenantId });
  check("Leer ajustes de WhatsApp", waGet.status === 200 && typeof unwrap(waGet.data)?.enabled === "boolean");

  const waPut = await req("PUT", "/whatsapp/settings", {
    token: owner.token,
    tenantId: owner.tenantId,
    body: { enabled: true, phoneNumber: "+593991234567", message: "Hola QA", buttonPosition: "left" },
  });
  check("Guardar ajustes de WhatsApp", waPut.status === 200 && unwrap(waPut.data)?.phoneNumber === "+593991234567");

  const waClick = await req("POST", "/whatsapp/track-click", { body: { tenantId: owner.tenantId, siteId } });
  check("Registrar clic de WhatsApp", waClick.status === 200 || waClick.status === 201, `HTTP ${waClick.status}`);
  const waSend = await req("POST", "/whatsapp/send", { token: owner.token, tenantId: owner.tenantId, body: { to: "0991234567", message: "Hola QA" } });
  const waSendData = unwrap(waSend.data);
  check("Envío sin credenciales responde controlado", (waSend.status === 200 || waSend.status === 201) && waSendData?.sent === false, `HTTP ${waSend.status}`);

  // ─── RESEÑAS ────────────────────────────────────────────────────────────
  console.log(cyan("Reseñas públicas y moderación"));
  const reviewEmail = `review-${TS}@example.com`;
  const reviewRes = await req("POST", "/reviews/public", {
    body: { tenantId: owner.tenantId, siteId, authorName: "Cliente Reseña QA", authorEmail: reviewEmail, rating: 4, content: "Muy buena atención en la prueba." },
  });
  const review = unwrap(reviewRes.data);
  check("Enviar reseña pública", (reviewRes.status === 201 || reviewRes.status === 200) && !!review?.id && review?.isPublished === false, `HTTP ${reviewRes.status}`);

  if (review?.id) {
    const publicBefore = await req("GET", `/reviews/published/${owner.tenantId}`);
    check("La reseña no se publica sola", !(unwrap(publicBefore.data) || []).some((r) => r.id === review.id));

    const adminList = await req("GET", "/reviews?page=1&limit=30", { token: owner.token, tenantId: owner.tenantId });
    check("Ver reseñas del negocio", adminList.status === 200 && (unwrap(adminList.data)?.data || []).some((r) => r.id === review.id));

    const publishReview = await req("PATCH", `/reviews/${review.id}/publish`, { token: owner.token, tenantId: owner.tenantId, body: { isPublished: true } });
    check("Publicar reseña", publishReview.status === 200 && unwrap(publishReview.data)?.isPublished === true);

    const publicAfter = await req("GET", `/reviews/published/${owner.tenantId}`);
    check("La reseña aparece en público", (unwrap(publicAfter.data) || []).some((r) => r.id === review.id));

    const deleteReview = await req("DELETE", `/reviews/${review.id}`, { token: owner.token, tenantId: owner.tenantId });
    check("Eliminar reseña", deleteReview.status === 200);
  }

  // ─── PANEL, PLANES Y AUDITORÍA ──────────────────────────────────────────
  console.log(cyan("Panel, planes, suscripción y auditoría"));
  const dashboard = await req("GET", `/dashboard/tenant/${owner.tenantId}`, { token: owner.token, tenantId: owner.tenantId });
  check("Panel del negocio", dashboard.status === 200 && !!unwrap(dashboard.data), `HTTP ${dashboard.status}`);

  const adminDashboard = await req("GET", "/dashboard/admin", { token: adminToken });
  check("Panel del administrador", adminDashboard.status === 200, `HTTP ${adminDashboard.status}`);

  const billingDashboard = await req("GET", "/dashboard/admin/billing", { token: adminToken });
  check("Panel de facturación global", billingDashboard.status === 200, `HTTP ${billingDashboard.status}`);

  const plansRes = await req("GET", "/plans?product=shop", { token: owner.token, tenantId: owner.tenantId });
  const plans = unwrap(plansRes.data) || [];
  const freePlan = plans.find((p) => p.slug === "free" || Number(p.price) === 0);
  freePlanId = freePlan?.id;
  check("Listar planes", plansRes.status === 200 && plans.length > 0, `HTTP ${plansRes.status}`);
  check("Existe un plan gratuito", !!freePlanId);

  const currentSub = await req("GET", "/subscriptions/current", { token: owner.token, tenantId: owner.tenantId });
  check("Consultar suscripción actual", currentSub.status === 200 && !!unwrap(currentSub.data)?.limits, `HTTP ${currentSub.status}`);

  const subHistory = await req("GET", "/subscriptions/history", { token: owner.token, tenantId: owner.tenantId });
  check("Historial de suscripción", subHistory.status === 200 && Array.isArray(unwrap(subHistory.data)), `HTTP ${subHistory.status}`);

  const auditList = await req("GET", "/audit?limit=10", { token: owner.token, tenantId: owner.tenantId });
  check("Auditoría del negocio", auditList.status === 200 && !!unwrap(auditList.data), `HTTP ${auditList.status}`);

  const auditActions = await req("GET", "/audit/actions", { token: owner.token, tenantId: owner.tenantId });
  check("Acciones de auditoría", auditActions.status === 200 && Array.isArray(unwrap(auditActions.data)), `HTTP ${auditActions.status}`);

  const auditGlobal = await req("GET", "/audit/global?limit=5", { token: adminToken });
  check("Auditoría global del administrador", auditGlobal.status === 200, `HTTP ${auditGlobal.status}`);

  // ─── BASE DE CONOCIMIENTOS ──────────────────────────────────────────────
  console.log(cyan("Base de conocimientos"));
  const kbCategories = await req("GET", "/knowledge-base/categories", { token: owner.token, tenantId: owner.tenantId });
  check("Categorías de ayuda", kbCategories.status === 200 && (unwrap(kbCategories.data)?.categories || []).length > 0);

  const kbCreate = await req("POST", "/knowledge-base", {
    token: adminToken,
    body: {
      title: `Artículo QA ${TS}`,
      category: "Comenzar",
      excerpt: "Prueba E2E",
      content: "Contenido de prueba suficiente para el artículo de ayuda.",
      isPublished: true,
    },
  });
  const kbArticle = unwrap(kbCreate.data);
  kbArticleId = kbArticle?.id;
  check("Crear artículo de ayuda", (kbCreate.status === 201 || kbCreate.status === 200) && !!kbArticleId, `HTTP ${kbCreate.status}`);

  if (kbArticleId) {
    const kbPublic = await req("GET", "/knowledge-base", { token: owner.token, tenantId: owner.tenantId });
    check("Ver artículos publicados", kbPublic.status === 200 && (unwrap(kbPublic.data) || []).some((a) => a.id === kbArticleId));

    const kbGet = await req("GET", `/knowledge-base/${kbArticle.slug}`, { token: owner.token, tenantId: owner.tenantId });
    check("Leer artículo por slug", kbGet.status === 200 && unwrap(kbGet.data)?.id === kbArticleId);

    const kbUpdate = await req("PUT", `/knowledge-base/${kbArticleId}`, { token: adminToken, body: { isPublished: false } });
    check("Despublicar artículo de ayuda", kbUpdate.status === 200 && unwrap(kbUpdate.data)?.isPublished === false);

    const kbHidden = await req("GET", `/knowledge-base/${kbArticle.slug}`, { token: owner.token, tenantId: owner.tenantId });
    check("El artículo despublicado no se ve", kbHidden.status === 404, `HTTP ${kbHidden.status}`);

    const kbForbidden = await req("POST", "/knowledge-base", {
      token: owner.token,
      tenantId: owner.tenantId,
      body: { title: "No permitido", content: "Contenido suficiente para pasar validación." },
    });
    check("Un dueño no puede crear artículos de ayuda (403)", kbForbidden.status === 403, `HTTP ${kbForbidden.status}`);

    const kbDelete = await req("DELETE", `/knowledge-base/${kbArticleId}`, { token: adminToken });
    check("Eliminar artículo de ayuda", kbDelete.status === 200);
    kbArticleId = null;
  }

  // ─── ADMIN DE NEGOCIOS ──────────────────────────────────────────────────
  console.log(cyan("Administración de negocios: suspender y reactivar"));
  const suspend = await req("POST", `/tenants/admin/${owner.tenantId}/suspend`, { token: adminToken });
  check("Suspender negocio", suspend.status === 200 || suspend.status === 201, `HTTP ${suspend.status}`);

  const blocked = await req("GET", "/products", { token: owner.token, tenantId: owner.tenantId });
  check("Un negocio suspendido queda bloqueado", blocked.status === 403, `HTTP ${blocked.status}`);

  const reactivate = await req("POST", `/tenants/admin/${owner.tenantId}/reactivate`, { token: adminToken });
  check("Reactivar negocio", reactivate.status === 200 || reactivate.status === 201, `HTTP ${reactivate.status}`);

  const allowed = await req("GET", "/products", { token: owner.token, tenantId: owner.tenantId });
  check("El negocio reactivado vuelve a funcionar", allowed.status === 200, `HTTP ${allowed.status}`);

  if (freePlanId) {
    const changePlan = await req("POST", `/tenants/admin/${owner.tenantId}/change-plan`, { token: adminToken, body: { planId: freePlanId } });
    check("Cambiar plan del negocio", changePlan.status === 200 || changePlan.status === 201, `HTTP ${changePlan.status}`);

    const currentPlan = await req("GET", `/plans/tenant/${owner.tenantId}`, { token: owner.token, tenantId: owner.tenantId });
    check("El plan del negocio se actualiza", unwrap(currentPlan.data)?.current?.id === freePlanId, `HTTP ${currentPlan.status}`);
  }

  const adminTenants = await req("GET", "/tenants/admin/all", { token: adminToken });
  check("Admin lista negocios", adminTenants.status === 200 && (Array.isArray(unwrap(adminTenants.data)) || Array.isArray(unwrap(adminTenants.data)?.items)), `HTTP ${adminTenants.status}`);

  console.log(cyan("Resultado"));
  console.log(`  PASS: ${pass}`);
  console.log(`  FAIL: ${fail}`);
  if (failures.length) {
    console.log("  Fallos:");
    for (const f of failures) console.log("   - " + f);
    process.exitCode = 1;
  }
}

async function cleanup() {
  if (process.env.CLEANUP === "false") {
    console.log(yellow("Limpieza desactivada (CLEANUP=false)"));
    return;
  }
  try {
    if (kbArticleId) {
      await prisma.knowledgeBaseArticle.deleteMany({ where: { id: kbArticleId } });
    }
    const users = await prisma.user.findMany({ where: { email: OWNER_EMAIL }, select: { id: true } });
    const userIds = users.map((u) => u.id);
    const tenantIds = owner?.tenantId ? [owner.tenantId] : [];
    if (tenantIds.length || userIds.length) {
      await prisma.invitation.deleteMany({ where: { OR: [{ tenantId: { in: tenantIds } }, { invitedBy: { in: userIds } }] } });
    }
    if (userIds.length) {
      await prisma.passwordResetToken.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: userIds } } });
    }
    await prisma.auditLog.deleteMany({ where: { OR: [{ tenantId: { in: tenantIds } }, { userId: { in: userIds } }] } });
    await prisma.user.deleteMany({ where: { email: OWNER_EMAIL } });
    await prisma.tenant.deleteMany({ where: { id: { in: tenantIds } } });
    console.log(yellow("Datos de prueba eliminados"));
  } catch (err) {
    console.log(yellow("No se pudieron limpiar los datos de prueba: " + err.message));
  }
}

main()
  .catch((err) => {
    fail += 1;
    console.error(red("FATAL: " + err.message));
    if (err.stack) console.error(err.stack);
    process.exitCode = 1;
  })
  .finally(async () => {
    await cleanup();
    await prisma.$disconnect();
  });
