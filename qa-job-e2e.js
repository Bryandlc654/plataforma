/* Prueba E2E de Klibix Job contra el API local.
 * Uso: node qa-job-e2e.js
 * Requiere el API en http://127.0.0.1:3001/api/v1 y la base migrada.
 */
const { PrismaClient } = require("@prisma/client");
const crypto = require("crypto");

const prisma = new PrismaClient();
const BASE = process.env.API_URL || "http://127.0.0.1:3001/api/v1";
const ADMIN = { email: "admin@plataforma.com", password: "Admin123!" };
const PASSWORD = "QaJob123!";
const TS = Date.now();
const CLIENT_EMAIL = `qa-job-client-${TS}@example.com`;
const FREELANCER_EMAIL = `qa-job-free-${TS}@example.com`;
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

let pass = 0;
let fail = 0;
let skip = 0;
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

async function req(method, path, { token, tenantId, body } = {}) {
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
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data, text };
}

async function upload(token, tenantId, purpose, name = "qa.png") {
  const form = new FormData();
  form.append("file", new Blob([PNG], { type: "image/png" }), name);
  const headers = { Authorization: `Bearer ${token}` };
  if (tenantId) headers["X-Tenant-Id"] = tenantId;
  const res = await fetch(`${BASE}/job/files?purpose=${purpose}`, { method: "POST", headers, body: form });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  const item = unwrap(data);
  must(res.ok && item?.id, `no se pudo subir ${purpose}: HTTP ${res.status} ${text.slice(0, 200)}`);
  return item.id;
}

async function uploadPortfolio(token, tenantId, name = "portfolio.png") {
  const form = new FormData();
  form.append("file", new Blob([PNG], { type: "image/png" }), name);
  const headers = { Authorization: `Bearer ${token}` };
  if (tenantId) headers["X-Tenant-Id"] = tenantId;
  const res = await fetch(`${BASE}/job/portfolio/media`, { method: "POST", headers, body: form });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  const item = unwrap(data);
  must(res.ok && item?.url && item?.type, `no se pudo subir media del portafolio: HTTP ${res.status} ${text.slice(0, 200)}`);
  return item;
}

async function registerJob(email) {
  const start = await req("POST", "/auth/start", { body: { email, product: "job" } });
  must(start.status === 200, `auth/start ${email}: HTTP ${start.status} ${start.text.slice(0, 200)}`);
  const verification = await prisma.emailVerification.findFirst({
    where: { email },
    orderBy: { createdAt: "desc" },
  });
  must(verification?.code, `no hay código de verificación para ${email}`);
  const verify = await req("POST", "/auth/verify-email", { body: { email, code: verification.code } });
  must(verify.status === 200, `verify-email ${email}: HTTP ${verify.status} ${verify.text.slice(0, 200)}`);
  const payload = unwrap(verify.data);
  must(payload?.accessToken, `verify-email sin token para ${email}`);
  must(payload?.tenants?.[0]?.id, `verify-email sin tenant para ${email}`);
  const tenantId = payload.tenants[0].id;
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { product: true } });
  must(tenant?.product === "job", `el tenant de ${email} no es product=job`);
  const setPassword = await req("POST", "/auth/set-password", {
    token: payload.accessToken,
    tenantId,
    body: { password: PASSWORD },
  });
  must(setPassword.status === 200, `set-password ${email}: HTTP ${setPassword.status}`);
  return { token: payload.accessToken, tenantId, userId: payload.user.id };
}

async function jobMe(token, tenantId) {
  const res = await req("GET", "/job/me", { token, tenantId });
  must(res.status === 200, `GET /job/me: HTTP ${res.status} ${res.text.slice(0, 200)}`);
  return unwrap(res.data);
}

async function adminFindIdentity(email) {
  const res = await req("GET", "/job/admin/identity?status=pending", { token: adminToken });
  must(res.status === 200, `admin identity: HTTP ${res.status}`);
  const rows = unwrap(res.data) || [];
  return rows.find((r) => r.profile?.email === email);
}

async function adminFindCredential(email) {
  const res = await req("GET", "/job/admin/credentials?status=pending", { token: adminToken });
  must(res.status === 200, `admin credentials: HTTP ${res.status}`);
  const rows = unwrap(res.data) || [];
  return rows.find((r) => r.profile?.email === email);
}

let adminToken = null;
let adminTenantId = null;
let client = null;
let freelancer = null;
let clientAccount = null;
let freelancerAccount = null;
let clientTenantId = null;
let freelancerTenantId = null;

async function createContract(title, amount) {
  const conversationId = conversation.id;
  const due = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
  const created = await req("POST", "/job/contracts", {
    token: client.token,
    tenantId: client.tenantId,
    body: {
      conversationId,
      title,
      scope: "Diseño, desarrollo y entrega de la solución acordada con el cliente, incluyendo pruebas y ajustes.",
      terms: "Dos rondas de cambios y entrega en la fecha acordada.",
      totalAmount: amount,
      milestones: [{ title: "Hito único", amount, dueDate: due }],
    },
  });
  must(created.status === 201 || created.status === 200, `crear contrato: HTTP ${created.status} ${created.text.slice(0, 300)}`);
  const contractId = unwrap(created.data).id;
  const sent = await req("POST", `/job/contracts/${contractId}/send`, { token: client.token, tenantId: client.tenantId });
  must(sent.status === 200 || sent.status === 201, `enviar contrato: HTTP ${sent.status}`);
  const freeAccept = await req("POST", `/job/contracts/${contractId}/accept`, { token: freelancer.token, tenantId: freelancer.tenantId });
  must(freeAccept.status === 200 || freeAccept.status === 201, `aceptar freelancer: HTTP ${freeAccept.status}`);
  const clientAccept = await req("POST", `/job/contracts/${contractId}/accept`, { token: client.token, tenantId: client.tenantId });
  must(clientAccept.status === 200 || clientAccept.status === 201, `aceptar cliente: HTTP ${clientAccept.status}`);
  const detail = await req("GET", `/job/contracts/${contractId}`, { token: client.token, tenantId: client.tenantId });
  const contract = unwrap(detail.data);
  must(contract.status === "active", `contrato ${title} no quedó activo (${contract.status})`);
  return contract;
}

async function fundSimulated(contract) {
  const milestone = contract.milestones[0];
  await prisma.jobEscrowPayment.create({
    data: {
      milestoneId: milestone.id,
      contractId: contract.id,
      clientId: client.profileId,
      provider: "paypal",
      status: "paid",
      amount: Number(milestone.amount),
      currency: contract.currency || "USD",
      clientTransactionId: crypto.randomUUID(),
      paidAt: new Date(),
      metadata: { qa: true, simulated: true },
    },
  });
  await prisma.jobMilestone.update({
    where: { id: milestone.id },
    data: { escrowStatus: "funded", fundedAt: new Date() },
  });
}

let conversation = null;

async function main() {
  console.log(cyan("Klibix Job E2E"));
  console.log(`API: ${BASE}`);
  console.log(`Cliente: ${CLIENT_EMAIL}`);
  console.log(`Freelancer: ${FREELANCER_EMAIL}`);

  // Admin
  const adminLogin = await req("POST", "/auth/login", { body: ADMIN });
  const adminPayload = unwrap(adminLogin.data);
  adminToken = adminPayload?.accessToken;
  adminTenantId = adminPayload?.tenants?.[0]?.id || null;
  check("Login del administrador", adminLogin.status === 200 && !!adminToken);
  if (!adminToken) throw new Error("Sin token de administrador no se puede continuar.");

  // Registro de cuentas Job
  clientAccount = await registerJob(CLIENT_EMAIL);
  clientTenantId = clientAccount.tenantId;
  client = { ...clientAccount, profileId: null };
  freelancerAccount = await registerJob(FREELANCER_EMAIL);
  freelancerTenantId = freelancerAccount.tenantId;
  freelancer = { ...freelancerAccount, profileId: null };
  check("Registro de cuenta cliente con product=job", !!client.token && !!clientTenantId);
  check("Registro de cuenta freelancer con product=job", !!freelancer.token && !!freelancerTenantId);

  // Onboarding
  const startClient = await req("POST", "/job/start", {
    token: client.token,
    tenantId: client.tenantId,
    body: { role: "client", displayName: "Cliente QA E2E", companyName: "QA E2E" },
  });
  must(startClient.status === 200 || startClient.status === 201, `job/start cliente: ${startClient.status} ${startClient.text.slice(0, 300)}`);
  client.profileId = unwrap(startClient.data).profile.id;

  const startFree = await req("POST", "/job/start", {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { role: "freelancer", displayName: "Freelancer QA E2E", category: "desarrollo" },
  });
  must(startFree.status === 200 || startFree.status === 201, `job/start freelancer: ${startFree.status} ${startFree.text.slice(0, 300)}`);
  freelancer.profileId = unwrap(startFree.data).profile.id;
  check("Onboarding de cliente y freelancer", !!client.profileId && !!freelancer.profileId);

  // Perfiles
  const clientProfile = await req("PUT", "/job/profile", {
    token: client.token,
    tenantId: client.tenantId,
    body: {
      displayName: "Cliente QA E2E",
      bio: "Empresa de prueba que publica proyectos para validar el flujo completo de Klibix Job.",
      country: "Ecuador",
      city: "Quito",
      companyName: "QA E2E",
    },
  });
  check("Guardar perfil de cliente", clientProfile.status === 200);

  const portfolioMedia = await uploadPortfolio(freelancer.token, freelancer.tenantId);
  const freelancerProfile = await req("PUT", "/job/profile", {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: {
      displayName: "Freelancer QA E2E",
      headline: "Desarrollador full stack",
      bio: "Desarrollador con experiencia en React, Node y bases de datos. Trabajo por hitos y entrego con pruebas.",
      category: "desarrollo",
      skills: ["React", "Node.js", "MySQL"],
      languages: ["Español", "Inglés"],
      hourlyRate: 20,
      country: "Ecuador",
      city: "Quito",
      portfolio: [
        {
          title: "Proyecto QA",
          mediaUrl: portfolioMedia.url,
          mediaType: portfolioMedia.type,
          description: "Demo E2E",
        },
      ],
    },
  });
  check("Guardar perfil de freelancer", freelancerProfile.status === 200);

  const externalLink = await req("PUT", "/job/profile", {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { portfolio: [{ title: "Enlace externo", url: "https://example.com/qa" }] },
  });
  check("El portafolio rechaza enlaces externos", externalLink.status === 400, `HTTP ${externalLink.status}`);

  const contactData = await req("PUT", "/job/profile", {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { bio: "Escríbeme a freelancer@example.com o al 099 123 4567" },
  });
  check("El perfil rechaza datos de contacto", contactData.status === 400, `HTTP ${contactData.status}`);

  // Identidad
  for (const person of [
    { account: client, email: CLIENT_EMAIL, name: "Cliente QA E2E", doc: `17${String(TS).slice(-8)}` },
    { account: freelancer, email: FREELANCER_EMAIL, name: "Freelancer QA E2E", doc: `18${String(TS).slice(-8)}` },
  ]) {
    const front = await upload(person.account.token, person.account.tenantId, "identity", "front.png");
    const back = await upload(person.account.token, person.account.tenantId, "identity", "back.png");
    const selfie = await upload(person.account.token, person.account.tenantId, "identity", "selfie.png");
    const submitted = await req("POST", "/job/identity", {
      token: person.account.token,
      tenantId: person.account.tenantId,
      body: {
        documentType: "dni",
        documentNumber: person.doc,
        country: "Ecuador",
        fullName: person.name,
        birthDate: "1990-01-01",
        frontFileId: front,
        backFileId: back,
        selfieFileId: selfie,
      },
    });
    check(`Enviar identidad (${person.name})`, submitted.status === 200 || submitted.status === 201);
    const pending = await adminFindIdentity(person.email);
    check(`Identidad aparece en revisión (${person.name})`, !!pending);
    if (pending) {
      const review = await req("POST", `/job/admin/identity/${pending.id}/review`, {
        token: adminToken,
        body: { decision: "verified" },
      });
      check(`Aprobar identidad (${person.name})`, review.status === 200 || review.status === 201);
    }
  }
  const clientMe = await jobMe(client.token, client.tenantId);
  const freeMe = await jobMe(freelancer.token, freelancer.tenantId);
  check("Cliente con identidad verificada", clientMe.profile?.identityStatus === "verified");
  check("Freelancer con identidad verificada", freeMe.profile?.identityStatus === "verified");

  // Certificación del freelancer
  const certFile = await upload(freelancer.token, freelancer.tenantId, "credential", "certificado.png");
  const credential = await req("POST", "/job/credentials", {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: {
      type: "certification",
      title: "Certificación QA E2E",
      issuer: "Klibix QA",
      issuedAt: "2025-01-15",
      credentialUrl: "https://example.com/certificado",
      fileId: certFile,
    },
  });
  check("Enviar certificación", credential.status === 200 || credential.status === 201);
  const pendingCredential = await adminFindCredential(FREELANCER_EMAIL);
  check("Certificación aparece en revisión", !!pendingCredential);
  if (pendingCredential) {
    const review = await req("POST", `/job/admin/credentials/${pendingCredential.id}/review`, {
      token: adminToken,
      body: { decision: "verified" },
    });
    check("Aprobar certificación", review.status === 200 || review.status === 201);
  }

  // Perfil público
  const visibility = await req("PUT", "/job/profile/visibility", {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { isPublic: true },
  });
  const publicSlug = unwrap(visibility.data)?.publicSlug;
  check("Publicar perfil del freelancer", visibility.status === 200 && !!publicSlug);
  if (publicSlug) {
    const publicProfile = await req("GET", `/job/freelancers/${publicSlug}`);
    check("Perfil público accesible", publicProfile.status === 200 && unwrap(publicProfile.data)?.displayName === "Freelancer QA E2E");
    const directory = await req("GET", "/job/freelancers?skill=React");
    const dir = unwrap(directory.data);
    check("Directorio encuentra al freelancer por habilidad", directory.status === 200 && (dir.items || []).some((i) => i.publicSlug === publicSlug));
  }

  // Proyecto
  const projectTitle = `Proyecto QA E2E ${TS}`;
  const projectRes = await req("POST", "/job/projects", {
    token: client.token,
    tenantId: client.tenantId,
    body: {
      title: projectTitle,
      description: "Necesitamos una landing page responsive con formulario de contacto, SEO básico y pruebas en móvil.",
      category: "desarrollo",
      skills: ["React", "SEO"],
      budgetType: "fixed",
      budgetAmount: 100,
      deadline: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10),
    },
  });
  check("Cliente publica proyecto", projectRes.status === 200 || projectRes.status === 201);
  const project = unwrap(projectRes.data);
  must(project?.id, "el proyecto no devolvió id");

  const listProjects = await req("GET", `/job/projects?q=${encodeURIComponent(projectTitle)}`, {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
  });
  const list = unwrap(listProjects.data);
  check("Freelancer ve el proyecto abierto", listProjects.status === 200 && (list.items || []).some((p) => p.id === project.id));

  const save = await req("POST", `/job/projects/${project.id}/save`, { token: freelancer.token, tenantId: freelancer.tenantId });
  check("Freelancer guarda el proyecto", save.status === 200 || save.status === 201);

  const proposalRes = await req("POST", `/job/projects/${project.id}/proposals`, {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: {
      amount: 100,
      deliveryDays: 10,
      coverLetter: "Puedo entregar la landing con React, SEO y pruebas responsive. Incluyo dos rondas de cambios.",
    },
  });
  check("Freelancer envía propuesta", proposalRes.status === 200 || proposalRes.status === 201);
  const proposal = unwrap(proposalRes.data);

  const proposals = await req("GET", `/job/projects/${project.id}/proposals`, { token: client.token, tenantId: client.tenantId });
  const proposalList = unwrap(proposals.data) || [];
  check("Cliente ve la propuesta", proposals.status === 200 && proposalList.some((p) => p.id === proposal.id));
  const shortlist = await req("POST", `/job/proposals/${proposal.id}/status`, {
    token: client.token,
    tenantId: client.tenantId,
    body: { status: "shortlisted" },
  });
  check("Cliente preselecciona la propuesta", shortlist.status === 200 || shortlist.status === 201);

  // Conversación
  const convRes = await req("POST", "/job/conversations", {
    token: client.token,
    tenantId: client.tenantId,
    body: { projectId: project.id, freelancerId: freelancer.profileId },
  });
  check("Abrir conversación del proyecto", convRes.status === 200 || convRes.status === 201);
  conversation = unwrap(convRes.data);
  must(conversation?.id, "la conversación no devolvió id");

  const blocked = await req("POST", `/job/conversations/${conversation.id}/messages`, {
    token: client.token,
    tenantId: client.tenantId,
    body: { body: "Mi correo es qa-job@example.com, escríbeme allí." },
  });
  check("Bloqueo de datos de contacto antes del contrato", blocked.status === 400, `HTTP ${blocked.status}`);

  const normalMessage = await req("POST", `/job/conversations/${conversation.id}/messages`, {
    token: client.token,
    tenantId: client.tenantId,
    body: { body: "Hola, revisemos el alcance del proyecto y el plazo." },
  });
  check("Enviar mensaje normal", normalMessage.status === 200 || normalMessage.status === 201);

  const offerRes = await req("POST", `/job/conversations/${conversation.id}/offers`, {
    token: client.token,
    tenantId: client.tenantId,
    body: { amount: 100, deliveryDays: 10, note: "Propuesta de precio y plazo para el proyecto." },
  });
  check("Cliente envía oferta", offerRes.status === 200 || offerRes.status === 201);
  const offer = unwrap(offerRes.data);
  const acceptOffer = await req("POST", `/job/offers/${offer.id}/respond`, {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { action: "accept" },
  });
  check("Freelancer acepta la oferta", acceptOffer.status === 200 || acceptOffer.status === 201);

  // Contrato principal
  const contract = await createContract("Contrato principal QA E2E", 100);
  check("Contrato activo con aceptación de ambas partes", contract.status === "active");

  const afterContractMessage = await req("POST", `/job/conversations/${conversation.id}/messages`, {
    token: client.token,
    tenantId: client.tenantId,
    body: { body: "Ya podemos compartir el correo: qa-job@example.com" },
  });
  check("Permitir contacto después del contrato activo", afterContractMessage.status === 200 || afterContractMessage.status === 201);

  const pdfRes = await fetch(`${BASE}/job/contracts/${contract.id}/pdf`, {
    headers: { Authorization: `Bearer ${client.token}`, "X-Tenant-Id": client.tenantId },
  });
  const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
  check("Descargar contrato en PDF", pdfRes.ok && pdfBytes.subarray(0, 5).toString("latin1") === "%PDF-");

  // Pago: se intenta con la pasarela y, si no hay credenciales, se simula en la base.
  const milestoneId = contract.milestones[0].id;
  const payAttempt = await req("POST", `/job/contracts/${contract.id}/milestones/${milestoneId}/pay`, {
    token: client.token,
    tenantId: client.tenantId,
    body: { provider: "paypal" },
  });
  if (payAttempt.status === 200 || payAttempt.status === 201) {
    skip += 1;
    console.log(yellow("Pago real de PayPal: enlace generado; no se completa automáticamente en esta prueba"));
  } else {
    check("Error controlado si la pasarela no está configurada", [400, 503].includes(payAttempt.status), `HTTP ${payAttempt.status}`);
  }
  await fundSimulated(contract);

  // Entrega
  const deliveryFile = await upload(freelancer.token, freelancer.tenantId, "delivery", "entrega.png");
  const deliveryRes = await req("POST", `/job/milestones/${milestoneId}/deliveries`, {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { message: "Entrego la landing terminada con pruebas responsive.", attachmentIds: [deliveryFile] },
  });
  check("Freelancer entrega el hito", deliveryRes.status === 200 || deliveryRes.status === 201);
  const delivery = unwrap(deliveryRes.data);

  const deliveries = await req("GET", `/job/milestones/${milestoneId}/deliveries`, { token: client.token, tenantId: client.tenantId });
  const deliveryList = unwrap(deliveries.data) || [];
  check("Cliente ve la entrega", deliveries.status === 200 && deliveryList.some((d) => d.id === delivery.id));

  const approve = await req("POST", `/job/deliveries/${delivery.id}/approve`, { token: client.token, tenantId: client.tenantId });
  check("Cliente aprueba la entrega y libera el pago", approve.status === 200 || approve.status === 201);

  const contractAfter = await req("GET", `/job/contracts/${contract.id}`, { token: client.token, tenantId: client.tenantId });
  const contractFinal = unwrap(contractAfter.data);
  check("Contrato completado tras liberar el único hito", contractFinal.status === "completed");
  check("Hito liberado", contractFinal.milestones[0].escrowStatus === "released");

  const wallet1 = await req("GET", "/job/wallet", { token: freelancer.token, tenantId: freelancer.tenantId });
  const walletData1 = unwrap(wallet1.data);
  check("Saldo del freelancer acreditado", wallet1.status === 200 && Number(walletData1.availableBalance) > 0, `saldo=${walletData1?.availableBalance}`);
  const balanceAfterRelease = Number(walletData1.availableBalance || 0);

  // Reseñas
  const reviewClient = await req("POST", `/job/contracts/${contract.id}/reviews`, {
    token: client.token,
    tenantId: client.tenantId,
    body: { rating: 5, comment: "Excelente trabajo y comunicación." },
  });
  const reviewFreelancer = await req("POST", `/job/contracts/${contract.id}/reviews`, {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { rating: 5, comment: "Cliente claro y puntual con los pagos." },
  });
  check("Cliente deja reseña", reviewClient.status === 200 || reviewClient.status === 201);
  check("Freelancer deja reseña", reviewFreelancer.status === 200 || reviewFreelancer.status === 201);
  if (publicSlug) {
    const publicProfile2 = await req("GET", `/job/freelancers/${publicSlug}`);
    const pp = unwrap(publicProfile2.data);
    check("Perfil público muestra calificación", publicProfile2.status === 200 && Number(pp.rating) === 5 && Number(pp.ratingCount) >= 1, `rating=${pp?.rating} count=${pp?.ratingCount}`);
  }

  // Retiro
  const withdrawal = await req("POST", "/job/withdrawals", {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { amount: Math.min(50, Math.max(10, Math.floor(balanceAfterRelease / 2))), method: "paypal", account: "qa-job-payout@example.com" },
  });
  check("Freelancer solicita retiro", withdrawal.status === 200 || withdrawal.status === 201);
  const withdrawalId = unwrap(withdrawal.data)?.id;
  const adminWithdrawals = await req("GET", "/job/admin/withdrawals?status=pending", { token: adminToken });
  const pendingWithdrawal = (unwrap(adminWithdrawals.data) || []).find((w) => w.profile?.email === FREELANCER_EMAIL);
  check("Administrador ve el retiro pendiente", !!pendingWithdrawal);
  if (pendingWithdrawal) {
    const resolved = await req("POST", `/job/admin/withdrawals/${pendingWithdrawal.id}/resolve`, {
      token: adminToken,
      body: { action: "paid", note: "Pago QA" },
    });
    check("Administrador marca el retiro como pagado", resolved.status === 200 || resolved.status === 201);
  }
  const wallet2 = await req("GET", "/job/wallet", { token: freelancer.token, tenantId: freelancer.tenantId });
  const walletData2 = unwrap(wallet2.data);
  check("Saldo baja al solicitar el retiro", Number(walletData2.availableBalance) < balanceAfterRelease);
  void withdrawalId;

  // Segundo contrato: disputa
  const disputeContract = await createContract("Contrato para disputa QA", 50);
  await fundSimulated(disputeContract);
  const disputeMilestone = disputeContract.milestones[0];
  const disputeRes = await req("POST", `/job/contracts/${disputeContract.id}/disputes`, {
    token: client.token,
    tenantId: client.tenantId,
    body: {
      milestoneId: disputeMilestone.id,
      reason: "La entrega no coincide con lo acordado",
      details: "Solicitamos revisión porque el entregable no incluye una parte del alcance.",
    },
  });
  check("Cliente abre disputa", disputeRes.status === 200 || disputeRes.status === 201);
  const adminDisputes = await req("GET", "/job/admin/disputes?status=open", { token: adminToken });
  const openDispute = (unwrap(adminDisputes.data) || []).find((d) => d.contract?.id === disputeContract.id);
  check("Administrador ve la disputa", !!openDispute);
  if (openDispute) {
    const resolved = await req("POST", `/job/admin/disputes/${openDispute.id}/resolve`, {
      token: adminToken,
      body: { action: "refund", resolution: "Se reembolsa al cliente porque la entrega no correspondía." },
    });
    check("Administrador resuelve la disputa con reembolso", resolved.status === 200 || resolved.status === 201);
    const refunds = await req("GET", "/job/admin/refunds", { token: adminToken });
    const refund = (unwrap(refunds.data) || []).find((r) => r.contract?.id === disputeContract.id);
    check("Reembolso pendiente visible para administración", !!refund);
    if (refund) {
      const marked = await req("POST", `/job/admin/payments/${refund.id}/mark-refunded`, { token: adminToken });
      check("Marcar reembolso manual completado", marked.status === 200 || marked.status === 201);
    }
  }

  // Tercer contrato: aprobación automática de entrega
  const autoContract = await createContract("Contrato para auto-aprobación QA", 20);
  await fundSimulated(autoContract);
  const autoMilestone = autoContract.milestones[0];
  const autoDeliveryFile = await upload(freelancer.token, freelancer.tenantId, "delivery", "auto.png");
  const autoDeliveryRes = await req("POST", `/job/milestones/${autoMilestone.id}/deliveries`, {
    token: freelancer.token,
    tenantId: freelancer.tenantId,
    body: { message: "Entrega para probar la aprobación automática.", attachmentIds: [autoDeliveryFile] },
  });
  const autoDelivery = unwrap(autoDeliveryRes.data);
  check("Entrega para auto-aprobación creada", autoDeliveryRes.status === 200 || autoDeliveryRes.status === 201);
  if (autoDelivery?.id) {
    await prisma.jobDelivery.update({ where: { id: autoDelivery.id }, data: { autoApproveAt: new Date(Date.now() - 1000) } });
    const run = await req("POST", "/job/admin/deliveries/auto-approve", { token: adminToken });
    check("Ejecutar aprobación automática", run.status === 200 || run.status === 201);
    const autoAfter = await req("GET", `/job/contracts/${autoContract.id}`, { token: client.token, tenantId: client.tenantId });
    const autoData = unwrap(autoAfter.data);
    const finalDelivery = autoData.milestones[0].deliveries?.find((d) => d.id === autoDelivery.id);
    check("Entrega aprobada automáticamente", finalDelivery?.status === "auto_approved");
  }

  // Métricas
  const metrics = await req("GET", "/job/admin/finance", { token: adminToken });
  const m = unwrap(metrics.data);
  check("Métricas financieras disponibles", metrics.status === 200 && m && Number(m.commissionEarned) > 0, JSON.stringify(m));
  check("Métricas registran contratos completados", Number(m?.completedContracts) >= 1);
  check("Métricas registran reseñas", Number(m?.reviewsCount) >= 1);

  console.log(cyan("Resultado"));
  console.log(`  PASS: ${pass}`);
  console.log(`  FAIL: ${fail}`);
  console.log(`  SKIP: ${skip}`);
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
    await prisma.user.deleteMany({ where: { email: { in: [CLIENT_EMAIL, FREELANCER_EMAIL] } } });
    await prisma.tenant.deleteMany({ where: { id: { in: [clientTenantId, freelancerTenantId].filter(Boolean) } } });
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
