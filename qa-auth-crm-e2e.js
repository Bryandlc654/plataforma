/* E2E de autenticación, invitaciones, RBAC, leads, analítica y publicación.
 * Uso: node qa-auth-crm-e2e.js
 */
const crypto = require("crypto");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const BASE = process.env.API_URL || "http://127.0.0.1:3001/api/v1";
const ADMIN = { email: "admin@plataforma.com", password: "Admin123!" };
const PASSWORD = "QaAuth123!";
const RESET_PASSWORD = "QaReset123!";
const TS = Date.now();
const OWNER_EMAIL = `qa-owner-${TS}@example.com`;
const INVITED_EMAIL = `qa-invited-${TS}@example.com`;
const REVOKED_INVITE_EMAIL = `qa-revoked-${TS}@example.com`;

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
  if (raw) return { status: res.status, text, headers: res.headers };
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, text };
}

async function register(email, product) {
  const start = await req("POST", "/auth/start", { body: { email, product } });
  must(start.status === 200, `auth/start ${email}: HTTP ${start.status} ${start.text.slice(0, 200)}`);
  const verification = await prisma.emailVerification.findFirst({ where: { email }, orderBy: { createdAt: "desc" } });
  must(verification?.code, `sin código para ${email}`);
  const verify = await req("POST", "/auth/verify-email", { body: { email, code: verification.code } });
  must(verify.status === 200, `verify-email: HTTP ${verify.status} ${verify.text.slice(0, 200)}`);
  const payload = unwrap(verify.data);
  must(payload?.accessToken && payload?.tenants?.[0]?.id, `payload incompleto para ${email}`);
  const tenantId = payload.tenants[0].id;
  const set = await req("POST", "/auth/set-password", { token: payload.accessToken, tenantId, body: { password: PASSWORD } });
  must(set.status === 200, `set-password: HTTP ${set.status} ${set.text.slice(0, 200)}`);
  return {
    token: payload.accessToken,
    refreshToken: payload.refreshToken,
    tenantId,
    userId: payload.user.id,
  };
}

async function login(email, password = PASSWORD) {
  const res = await req("POST", "/auth/login", { body: { email, password } });
  const payload = unwrap(res.data);
  return {
    status: res.status,
    token: payload?.accessToken,
    refreshToken: payload?.refreshToken,
    userId: payload?.user?.id,
    tenants: payload?.tenants,
    text: res.text,
  };
}

let adminToken = null;
let owner = null;
let invited = null;
let customRoleId = null;
let publishedSiteId = null;
let ownerTenant = null;

async function main() {
  console.log(cyan("Klibix Auth/CRM/Publicación E2E"));
  console.log(`API: ${BASE}`);

  const adminLogin = await login(ADMIN.email, ADMIN.password);
  adminToken = adminLogin.token;
  check("Login del administrador", adminLogin.status === 200 && !!adminToken, `HTTP ${adminLogin.status}`);
  if (!adminToken) throw new Error("Sin token admin");

  // ─── SESIÓN Y TOKENS ────────────────────────────────────────────────────
  console.log(cyan("Sesión: perfil, refresco y revocación"));
  owner = await register(OWNER_EMAIL, "shop");
  ownerTenant = owner.tenantId;
  check("Registro de la cuenta dueña", !!owner.token && !!ownerTenant);

  const me = await req("GET", "/auth/me", { token: owner.token, tenantId: owner.tenantId });
  check("GET /auth/me devuelve la sesión", me.status === 200 && unwrap(me.data)?.email === OWNER_EMAIL);

  const refreshed = await req("POST", "/auth/refresh", { body: { refreshToken: owner.refreshToken } });
  const refreshedPayload = unwrap(refreshed.data);
  check("Refrescar token", refreshed.status === 200 && !!refreshedPayload?.accessToken && !!refreshedPayload?.refreshToken, `HTTP ${refreshed.status}`);
  const rotatedRefresh = refreshedPayload?.refreshToken;

  const profileWithNew = await req("GET", "/users/profile", { token: refreshedPayload?.accessToken, tenantId: owner.tenantId });
  check("El token refrescado funciona", profileWithNew.status === 200 && unwrap(profileWithNew.data)?.email === OWNER_EMAIL);

  const reuse = await req("POST", "/auth/refresh", { body: { refreshToken: owner.refreshToken } });
  check("Reutilizar un refresh token rotado se rechaza", reuse.status === 401, `HTTP ${reuse.status}`);

  // ─── RECUPERACIÓN DE CONTRASEÑA ─────────────────────────────────────────
  console.log(cyan("Recuperación de contraseña"));
  const forgotUnknown = await req("POST", "/auth/forgot-password", { body: { email: `nadie-${TS}@example.com` } });
  check("Forgot-password responde igual para correos inexistentes", forgotUnknown.status === 200 && !!unwrap(forgotUnknown.data)?.message);

  const forgotOwner = await req("POST", "/auth/forgot-password", { body: { email: OWNER_EMAIL } });
  check("Forgot-password para la cuenta real", forgotOwner.status === 200);

  const rawToken = crypto.randomUUID();
  const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
  await prisma.passwordResetToken.create({
    data: { token: hashedToken, userId: owner.userId, expiresAt: new Date(Date.now() + 60 * 60 * 1000) },
  });

  const reset = await req("POST", "/auth/reset-password", { body: { token: rawToken, newPassword: RESET_PASSWORD } });
  check("Restablecer contraseña con token válido", reset.status === 200, `HTTP ${reset.status} ${reset.text.slice(0, 160)}`);

  const loginReset = await login(OWNER_EMAIL, RESET_PASSWORD);
  check("Iniciar sesión con la contraseña restablecida", loginReset.status === 200 && !!loginReset.token);
  const loginOld = await login(OWNER_EMAIL, PASSWORD);
  check("La contraseña anterior ya no sirve", loginOld.status === 401, `HTTP ${loginOld.status}`);

  const refreshAfterReset = await req("POST", "/auth/refresh", { body: { refreshToken: rotatedRefresh } });
  check("El reset revoca los refresh tokens previos", refreshAfterReset.status === 401, `HTTP ${refreshAfterReset.status}`);

  const resetReuse = await req("POST", "/auth/reset-password", { body: { token: rawToken, newPassword: "OtraClave123!" } });
  check("El token de reset no se puede reutilizar", resetReuse.status === 400, `HTTP ${resetReuse.status}`);

  // ─── PERFIL Y CAMBIO DE CONTRASEÑA ──────────────────────────────────────
  console.log(cyan("Perfil y cambio de contraseña"));
  const updatedProfile = await req("PUT", "/users/profile", {
    token: loginReset.token,
    tenantId: ownerTenant,
    body: { firstName: "Dueña", lastName: "QA", phone: "0999999999" },
  });
  check("Actualizar perfil", updatedProfile.status === 200 && unwrap(updatedProfile.data)?.firstName === "Dueña", `HTTP ${updatedProfile.status}`);

  const readProfile = await req("GET", "/users/profile", { token: loginReset.token, tenantId: ownerTenant });
  check("El perfil guarda los cambios", unwrap(readProfile.data)?.phone === "0999999999");

  const changed = await req("PATCH", "/users/password", {
    token: loginReset.token,
    tenantId: ownerTenant,
    body: { currentPassword: RESET_PASSWORD, newPassword: PASSWORD },
  });
  check("Cambiar contraseña con la actual", changed.status === 200, `HTTP ${changed.status} ${changed.text.slice(0, 160)}`);

  const loginBack = await login(OWNER_EMAIL, PASSWORD);
  check("Iniciar sesión con la contraseña nueva", loginBack.status === 200 && !!loginBack.token);
  const loginResetAgain = await login(OWNER_EMAIL, RESET_PASSWORD);
  check("La contraseña restablecida ya no sirve", loginResetAgain.status === 401, `HTTP ${loginResetAgain.status}`);

  owner = { ...owner, token: loginBack.token, refreshToken: loginBack.refreshToken };

  // ─── INVITACIONES ───────────────────────────────────────────────────────
  console.log(cyan("Invitaciones de equipo"));
  const viewerRole = await prisma.role.findFirst({ where: { name: "viewer", tenantId: null, isSystem: true }, select: { id: true } });
  must(viewerRole?.id, "no existe el rol viewer");

  const invite = await req("POST", "/invitations", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { email: INVITED_EMAIL, roleId: viewerRole.id },
  });
  const invitation = unwrap(invite.data);
  check("Crear invitación", (invite.status === 201 || invite.status === 200) && !!invitation?.token, `HTTP ${invite.status} ${invite.text.slice(0, 200)}`);

  const preview = await req("GET", `/invitations/${invitation.token}/preview`);
  const previewData = unwrap(preview.data);
  check("Previsualizar invitación pública", preview.status === 200 && previewData?.email === INVITED_EMAIL && previewData?.status === "pending");
  check("La invitación muestra el negocio y el rol", previewData?.tenantName?.length > 0 && previewData?.role?.length > 0);

  const listInvites = await req("GET", "/invitations", { token: owner.token, tenantId: ownerTenant });
  const inviteList = unwrap(listInvites.data) || [];
  check("Listar invitaciones del negocio", listInvites.status === 200 && inviteList.some((i) => i.id === invitation.id));

  invited = await register(INVITED_EMAIL, "shop");
  const accept = await req("POST", `/invitations/${invitation.token}/accept`, { token: invited.token });
  check("Aceptar la invitación", accept.status === 200 || accept.status === 201, `HTTP ${accept.status} ${accept.text.slice(0, 200)}`);

  const invitedTenants = await req("GET", "/users/tenants", { token: invited.token });
  const tenantList = unwrap(invitedTenants.data) || [];
  check("El invitado ve el negocio en su lista", invitedTenants.status === 200 && tenantList.some((t) => t.id === ownerTenant));

  const viewerProducts = await req("GET", "/products", { token: invited.token, tenantId: ownerTenant });
  check("El viewer puede leer productos del negocio", viewerProducts.status === 200, `HTTP ${viewerProducts.status}`);

  const viewerWrite = await req("POST", "/products", {
    token: invited.token,
    tenantId: ownerTenant,
    body: { name: "No permitido QA", price: 1, stock: 1 },
  });
  check("El viewer no puede crear productos (403)", viewerWrite.status === 403, `HTTP ${viewerWrite.status}`);

  const acceptAgain = await req("POST", `/invitations/${invitation.token}/accept`, { token: invited.token });
  check("Aceptar dos veces la misma invitación se rechaza", acceptAgain.status === 400, `HTTP ${acceptAgain.status}`);

  const revokeInvite = await req("POST", "/invitations", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { email: REVOKED_INVITE_EMAIL, roleId: viewerRole.id },
  });
  const revoked = unwrap(revokeInvite.data);
  const revoke = await req("DELETE", `/invitations/${revoked?.id}`, { token: owner.token, tenantId: ownerTenant });
  check("Revocar invitación", revoke.status === 200 && unwrap(revoke.data)?.status === "revoked", `HTTP ${revoke.status}`);
  const previewRevoked = await req("GET", `/invitations/${revoked?.token}/preview`);
  const revokedPreview = unwrap(previewRevoked.data);
  check("La invitación revocada queda marcada como revocada", previewRevoked.status === 200 && revokedPreview?.status === "revoked", `HTTP ${previewRevoked.status} estado=${revokedPreview?.status}`);
  const mineInvites = await req("GET", "/invitations/mine", { token: invited.token });
  const mineList = unwrap(mineInvites.data) || [];
  check("La invitación revocada no aparece como pendiente", mineInvites.status === 200 && !mineList.some((i) => i.id === revoked?.id));

  // ─── ROLES PERSONALIZADOS ───────────────────────────────────────────────
  console.log(cyan("Roles personalizados y permisos"));
  const perms = await req("GET", "/roles/permissions", { token: owner.token, tenantId: ownerTenant });
  const permissionList = unwrap(perms.data) || [];
  const permId = (name) => permissionList.find((p) => p.name === name)?.id;
  const readPerm = permId("site.read");
  const analyticsPerm = permId("analytics.view");
  const leadPerm = permId("lead.read");
  must(readPerm && analyticsPerm && leadPerm, "no se encontraron los permisos base");

  const roleName = `QA Rol ${TS}`;
  const createdRole = await req("POST", "/roles", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { name: roleName, description: "Rol de prueba E2E", permissionIds: [readPerm, analyticsPerm] },
  });
  const role = unwrap(createdRole.data);
  customRoleId = role?.id;
  check("Crear rol personalizado", (createdRole.status === 201 || createdRole.status === 200) && !!customRoleId, `HTTP ${createdRole.status} ${createdRole.text.slice(0, 160)}`);

  const duplicateRole = await req("POST", "/roles", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { name: roleName, permissionIds: [readPerm] },
  });
  check("No se puede repetir el nombre del rol", duplicateRole.status === 409, `HTTP ${duplicateRole.status}`);

  const updateRole = await req("PATCH", `/roles/${customRoleId}`, {
    token: owner.token,
    tenantId: ownerTenant,
    body: { description: "Rol QA actualizado" },
  });
  check("Actualizar rol personalizado", updateRole.status === 200 && unwrap(updateRole.data)?.description === "Rol QA actualizado");

  const setPerms = await req("PUT", `/roles/${customRoleId}/permissions`, {
    token: owner.token,
    tenantId: ownerTenant,
    body: { permissionIds: [leadPerm] },
  });
  const rolePerms = unwrap(setPerms.data)?.permissions || [];
  check("Cambiar permisos del rol", setPerms.status === 200 && rolePerms.some((p) => p.permission?.name === "lead.read"));

  const invitedMembership = await prisma.userTenant.findUnique({
    where: { userId_tenantId: { userId: invited.userId, tenantId: ownerTenant } },
    select: { id: true },
  });
  must(invitedMembership?.id, "el invitado no quedó como miembro");

  const assign = await req("POST", "/roles/assign", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { userTenantId: invitedMembership.id, roleId: customRoleId },
  });
  check("Asignar el rol personalizado", (assign.status === 201 || assign.status === 200), `HTTP ${assign.status} ${assign.text.slice(0, 160)}`);

  const myPerms = await req("GET", `/roles/my-permissions/${ownerTenant}`, { token: invited.token });
  const myPermsData = unwrap(myPerms.data);
  check("El usuario recibe los permisos del rol", myPerms.status === 200 && (myPermsData?.permissions || []).includes("lead.read"), `HTTP ${myPerms.status}`);

  const unassign = await req("DELETE", `/roles/remove/${invitedMembership.id}/${customRoleId}`, { token: owner.token, tenantId: ownerTenant });
  check("Quitar el rol personalizado", unassign.status === 200, `HTTP ${unassign.status}`);

  const deleteRole = await req("DELETE", `/roles/${customRoleId}`, { token: owner.token, tenantId: ownerTenant });
  check("Eliminar rol personalizado", deleteRole.status === 200, `HTTP ${deleteRole.status}`);
  customRoleId = null;

  // ─── LEADS ──────────────────────────────────────────────────────────────
  console.log(cyan("Leads: formulario público, embudo y exportación"));
  const leadEmail = `lead-${TS}@example.com`;
  const publicLead = await req("POST", `/leads/submit/${ownerTenant}`, {
    body: { name: "Prospecto QA", email: leadEmail, phone: "0988888888", message: "Hola desde el E2E" },
  });
  const lead = unwrap(publicLead.data);
  check("Lead desde formulario público", (publicLead.status === 201 || publicLead.status === 200) && lead?.email === leadEmail, `HTTP ${publicLead.status} ${publicLead.text.slice(0, 200)}`);

  const manualLead = await req("POST", "/leads", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { name: "Prospecto Manual QA", email: `manual-${TS}@example.com`, phone: "0977777777" },
  });
  check("Crear lead manualmente", (manualLead.status === 201 || manualLead.status === 200), `HTTP ${manualLead.status}`);

  const leadsList = await req("GET", "/leads?page=1&pageSize=10", { token: owner.token, tenantId: ownerTenant });
  const leadsPage = unwrap(leadsList.data);
  check("Listar leads paginados", leadsList.status === 200 && leadsPage?.total >= 2 && leadsPage.items.some((l) => l.id === lead.id));

  const leadsStats = await req("GET", "/leads/stats", { token: owner.token, tenantId: ownerTenant });
  const stats = unwrap(leadsStats.data);
  check("Estadísticas de leads", leadsStats.status === 200 && stats?.total >= 2 && Array.isArray(stats.byStatus));

  const moveLead = await req("PUT", `/leads/${lead.id}/status`, {
    token: owner.token,
    tenantId: ownerTenant,
    body: { status: "contacted" },
  });
  check("Mover lead a contactado", moveLead.status === 200 && unwrap(moveLead.data)?.status === "contacted");

  const badStatus = await req("PUT", `/leads/${lead.id}/status`, {
    token: owner.token,
    tenantId: ownerTenant,
    body: { status: "inventado" },
  });
  check("Estado de lead inválido rechazado", badStatus.status === 400, `HTTP ${badStatus.status}`);

  const bulkLead = await req("PUT", "/leads/bulk-status", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { ids: [lead.id], status: "qualified" },
  });
  check("Cambio de estado en lote", bulkLead.status === 200 && Number(unwrap(bulkLead.data)?.count) === 1);

  const csv = await req("GET", "/leads/export", { token: owner.token, tenantId: ownerTenant, raw: true });
  check("Exportar leads a CSV", csv.status === 200 && csv.text.includes("Nombre,Email") && csv.text.includes(leadEmail), `HTTP ${csv.status}`);

  // ─── ANALÍTICA ──────────────────────────────────────────────────────────
  console.log(cyan("Analítica pública y resumen"));
  const trackView = await req("POST", "/analytics/track", { body: { tenantId: ownerTenant, type: "pageview", path: "/qa", referrer: "https://example.com" } });
  check("Registrar visita pública", trackView.status === 200 || trackView.status === 201, `HTTP ${trackView.status}`);
  const trackClick = await req("POST", "/analytics/track", { body: { tenantId: ownerTenant, type: "click", path: "/qa" } });
  check("Registrar clic público", trackClick.status === 200 || trackClick.status === 201, `HTTP ${trackClick.status}`);
  const trackInvalid = await req("POST", "/analytics/track", { body: { tenantId: ownerTenant } });
  check("Evento sin tipo no se registra", unwrap(trackInvalid.data)?.tracked === false);

  const overview = await req("GET", "/analytics/overview?period=30d", { token: owner.token, tenantId: ownerTenant });
  const overviewData = unwrap(overview.data);
  check("Resumen de analítica", overview.status === 200 && overviewData?.summary?.totalViews >= 1 && overviewData.summary.totalClicks >= 1, `HTTP ${overview.status}`);

  // ─── PUBLICACIÓN Y SEO ──────────────────────────────────────────────────
  console.log(cyan("Publicación del sitio: HTML, sitemap y robots"));
  const templates = await req("GET", "/templates", { token: owner.token, tenantId: ownerTenant });
  const templateList = unwrap(templates.data) || [];
  const templateId = templateList[0]?.id;
  must(templateId, "no hay plantillas disponibles");

  const subdomain = `qa-pub-${TS}`;
  const site = await req("POST", "/sites", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { name: `Sitio QA ${TS}`, subdomain, templateId },
  });
  const createdSite = unwrap(site.data);
  publishedSiteId = createdSite?.id;
  check("Crear sitio", (site.status === 201 || site.status === 200) && !!publishedSiteId, `HTTP ${site.status} ${site.text.slice(0, 160)}`);

  if (publishedSiteId) {
    const pages = await req("GET", `/sites/${publishedSiteId}/pages`, { token: owner.token, tenantId: ownerTenant });
    const pageList = unwrap(pages.data) || [];
    if (!pageList.length) {
      await req("POST", `/sites/${publishedSiteId}/pages`, {
        token: owner.token,
        tenantId: ownerTenant,
        body: { name: "Inicio QA", slug: `inicio-${TS}`, path: "/" },
      });
    }

    const publish = await req("POST", `/sites/${publishedSiteId}/publish`, { token: owner.token, tenantId: ownerTenant });
    check("Publicar sitio", publish.status === 200 || publish.status === 201, `HTTP ${publish.status} ${publish.text.slice(0, 160)}`);

    const html = await req("GET", `/p/${subdomain}`, { raw: true });
    check("Sitio público responde HTML", html.status === 200 && html.text.length > 100, `HTTP ${html.status}`);

    const sitemap = await req("GET", `/p/${subdomain}/sitemap.xml`, { raw: true });
    check("Sitemap contiene las páginas", sitemap.status === 200 && sitemap.text.includes("<urlset") && sitemap.text.includes(subdomain), `HTTP ${sitemap.status}`);

    const robots = await req("GET", `/p/${subdomain}/robots.txt`, { raw: true });
    check("Robots apunta al sitemap", robots.status === 200 && robots.text.includes("User-agent: *") && robots.text.includes("/sitemap.xml"), `HTTP ${robots.status}`);

    const previewSite = await req("GET", `/sites/${publishedSiteId}/preview`, { token: owner.token, tenantId: ownerTenant });
    check("Previsualización del sitio", previewSite.status === 200 && !!unwrap(previewSite.data)?.site);

    const unpublish = await req("POST", `/sites/${publishedSiteId}/unpublish`, { token: owner.token, tenantId: ownerTenant });
    check("Despublicar sitio", unpublish.status === 200 || unpublish.status === 201, `HTTP ${unpublish.status}`);

    const htmlAfter = await req("GET", `/p/${subdomain}`, { raw: true });
    check("El sitio despublicado da 404", htmlAfter.status === 404, `HTTP ${htmlAfter.status}`);

    const sitemapAfter = await req("GET", `/p/${subdomain}/sitemap.xml`, { raw: true });
    check("El sitemap despublicado da 404", sitemapAfter.status === 404, `HTTP ${sitemapAfter.status}`);
  }

  // ─── ADMIN Y RBAC ───────────────────────────────────────────────────────
  console.log(cyan("Administración y control de acceso"));
  const adminUsers = await req("GET", `/users/admin/all?search=${encodeURIComponent(OWNER_EMAIL)}`, { token: adminToken });
  const adminUsersData = unwrap(adminUsers.data);
  check("Admin busca usuarios", adminUsers.status === 200 && (adminUsersData?.users || adminUsersData?.items || []).some((u) => u.email === OWNER_EMAIL), `HTTP ${adminUsers.status}`);

  const ownerAdminUsers = await req("GET", "/users/admin/all", { token: owner.token, tenantId: ownerTenant });
  check("Un dueño no puede listar todos los usuarios (403)", ownerAdminUsers.status === 403, `HTTP ${ownerAdminUsers.status}`);

  const adminAnalytics = await req("GET", `/analytics/admin/${ownerTenant}?period=30d`, { token: adminToken });
  check("Admin consulta analítica de un negocio", adminAnalytics.status === 200, `HTTP ${adminAnalytics.status}`);

  const ownerAnalytics = await req("GET", `/analytics/admin/${ownerTenant}`, { token: owner.token, tenantId: ownerTenant });
  check("Un dueño no puede usar la analítica global (403)", ownerAnalytics.status === 403, `HTTP ${ownerAnalytics.status}`);

  // ─── NOTIFICACIONES ─────────────────────────────────────────────────────
  console.log(cyan("Tokens de notificaciones"));
  const pushToken = `qa-push-${TS}`;
  const push = await req("POST", "/notifications/push-token", {
    token: owner.token,
    tenantId: ownerTenant,
    body: { token: pushToken, device: "qa" },
  });
  check("Registrar token de push", push.status === 200 || push.status === 201, `HTTP ${push.status}`);
  const pushRemoved = await req("DELETE", `/notifications/push-token/${pushToken}`, { token: owner.token, tenantId: ownerTenant });
  check("Quitar token de push", pushRemoved.status === 200, `HTTP ${pushRemoved.status}`);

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
  const emails = [OWNER_EMAIL, INVITED_EMAIL, REVOKED_INVITE_EMAIL];
  const tenantIds = [ownerTenant, invited?.tenantId].filter(Boolean);
  try {
    if (customRoleId) {
      await prisma.userTenantRole.deleteMany({ where: { roleId: customRoleId } });
      await prisma.rolePermission.deleteMany({ where: { roleId: customRoleId } });
      await prisma.role.deleteMany({ where: { id: customRoleId } });
    }
    const users = await prisma.user.findMany({ where: { email: { in: emails } }, select: { id: true } });
    const userIds = users.map((u) => u.id);
    if (tenantIds.length || userIds.length) {
      await prisma.invitation.deleteMany({
        where: { OR: [{ tenantId: { in: tenantIds } }, { invitedBy: { in: userIds } }] },
      });
    }
    if (userIds.length) {
      await prisma.passwordResetToken.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.auditLog.deleteMany({ where: { userId: { in: userIds } } });
    }
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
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
