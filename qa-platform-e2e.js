/* E2E de flujos de plataforma: Shop, Food, cupones, pedidos públicos y RBAC.
 * Uso: node qa-platform-e2e.js
 */
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const BASE = process.env.API_URL || "http://127.0.0.1:3001/api/v1";
const ADMIN = { email: "admin@plataforma.com", password: "Admin123!" };
const PASSWORD = "QaPlat123!";
const TS = Date.now();
const SHOP_EMAIL = `qa-shop-${TS}@example.com`;
const FOOD_EMAIL = `qa-food-${TS}@example.com`;
const EMPLOYEE_EMAIL = `qa-employee-${TS}@example.com`;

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
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { product: true, slug: true } });
  must(tenant?.product === product, `tenant de ${email} no es ${product}`);
  const set = await req("POST", "/auth/set-password", { token: payload.accessToken, tenantId, body: { password: PASSWORD } });
  must(set.status === 200, `set-password: HTTP ${set.status}`);
  return { token: payload.accessToken, tenantId, userId: payload.user.id, slug: tenant.slug };
}

async function login(email) {
  const res = await req("POST", "/auth/login", { body: { email, password: PASSWORD } });
  const payload = unwrap(res.data);
  must(res.status === 200 && payload?.accessToken, `login ${email}: HTTP ${res.status}`);
  return { token: payload.accessToken, tenantId: payload.tenants?.[0]?.id };
}

let adminToken = null;
let shop = null;
let food = null;
let employee = null;
let shopProduct = null;
let foodProduct = null;
let shopSite = null;
let shopSubdomain = null;

async function main() {
  console.log(cyan("Klibix Platform E2E"));
  console.log(`API: ${BASE}`);

  const adminLogin = await req("POST", "/auth/login", { body: ADMIN });
  adminToken = unwrap(adminLogin.data)?.accessToken;
  check("Login del administrador", adminLogin.status === 200 && !!adminToken);
  if (!adminToken) throw new Error("Sin token admin");

  // ─── SHOP ────────────────────────────────────────────────────────────────
  console.log(cyan("Shop: registro, catálogo, cupón, checkout y pedido"));
  shop = await register(SHOP_EMAIL, "shop");
  check("Registro de cuenta Shop", !!shop.token && !!shop.tenantId);

  const category = await req("POST", "/product-categories", { token: shop.token, tenantId: shop.tenantId, body: { name: `Categoría QA ${TS}` } });
  const categoryId = unwrap(category.data)?.id;
  check("Crear categoría de producto", (category.status === 201 || category.status === 200) && !!categoryId);

  const product = await req("POST", "/products", {
    token: shop.token,
    tenantId: shop.tenantId,
    body: {
      name: `Producto QA ${TS}`,
      description: "Producto de prueba E2E",
      price: 25,
      stock: 5,
      isActive: true,
      categoryId,
    },
  });
  shopProduct = unwrap(product.data);
  check("Crear producto con stock", (product.status === 201 || product.status === 200) && !!shopProduct?.id);

  const listProducts = await req("GET", "/products", { token: shop.token, tenantId: shop.tenantId });
  const productList = unwrap(listProducts.data) || [];
  check("Listar productos de la tienda", listProducts.status === 200 && productList.some((p) => p.id === shopProduct.id));

  const couponCode = `QA${TS.toString(36).slice(-6).toUpperCase()}`;
  const coupon = await req("POST", "/coupons", {
    token: shop.token,
    tenantId: shop.tenantId,
    body: { code: couponCode, type: "percentage", value: 10, maxUses: 1 },
  });
  check("Crear cupón", coupon.status === 200 || coupon.status === 201);

  const couponCheck = await req("GET", `/coupons/validate/${couponCode}`, { token: shop.token, tenantId: shop.tenantId });
  check("Validar cupón", couponCheck.status === 200);

  const templates = await req("GET", "/templates", { token: shop.token, tenantId: shop.tenantId });
  const templateList = unwrap(templates.data) || [];
  const templateId = templateList[0]?.id;
  must(templateId, "no hay plantillas disponibles para crear el sitio");

  const site = await req("POST", "/sites", {
    token: shop.token,
    tenantId: shop.tenantId,
    body: { name: `Tienda QA ${TS}`, subdomain: `qa-shop-${TS}`, templateId },
  });
  shopSite = unwrap(site.data);
  shopSubdomain = `qa-shop-${TS}`;
  check("Crear sitio de la tienda", (site.status === 201 || site.status === 200) && !!shopSite?.id);

  if (shopSite?.id) {
    const pages = await req("GET", `/sites/${shopSite.id}/pages`, { token: shop.token, tenantId: shop.tenantId });
    const pageList = unwrap(pages.data) || [];
    if (!pageList.length) {
      await req("POST", `/sites/${shopSite.id}/pages`, {
        token: shop.token,
        tenantId: shop.tenantId,
        body: { name: "Inicio QA", slug: `inicio-${TS}`, path: "/" },
      });
    }
    const publish = await req("POST", `/sites/${shopSite.id}/publish`, { token: shop.token, tenantId: shop.tenantId });
    check("Publicar sitio de la tienda", publish.status === 200 || publish.status === 201, `HTTP ${publish.status} ${publish.text.slice(0, 160)}`);
  }

  const publicHtml = await fetch(`${BASE}/p/${shopSubdomain}`);
  const html = await publicHtml.text();
  check("Sitio público responde HTML", publicHtml.ok && html.length > 100, `HTTP ${publicHtml.status}`);

  const checkout = await req("POST", `/p/${shopSubdomain}/orders`, {
    body: {
      items: [{ productId: shopProduct.id, quantity: 2 }],
      customerName: "Cliente Shop QA",
      customerPhone: "0991234567",
      customerEmail: "buyer-shop-qa@example.com",
      couponCode,
      fulfillment: "delivery",
      address: "Calle QA 123",
      city: "Quito",
      paymentMethod: "cod",
    },
  });
  const order = unwrap(checkout.data);
  check("Checkout público contra entrega", checkout.status === 201 || checkout.status === 200, `HTTP ${checkout.status} ${checkout.text.slice(0, 200)}`);
  check("Descuento del cupón aplicado", !!order && Number(order.totalAmount) === 45, `total=${order?.totalAmount}`);

  if (order?.id) {
    const orderDetail = await req("GET", `/orders/${order.id}`, { token: shop.token, tenantId: shop.tenantId });
    check("Pedido visible en el panel", orderDetail.status === 200 && unwrap(orderDetail.data)?.id === order.id);

    const productAfter = await req("GET", `/products/${shopProduct.id}`, { token: shop.token, tenantId: shop.tenantId });
    check("Stock descontado tras la compra", Number(unwrap(productAfter.data)?.stock) === 3, `stock=${unwrap(productAfter.data)?.stock}`);

    const shipped = await req("PUT", `/orders/${order.id}/status`, { token: shop.token, tenantId: shop.tenantId, body: { status: "shipped" } });
    check("Cambiar pedido a enviado", shipped.status === 200);
    const delivered = await req("PUT", `/orders/${order.id}/status`, { token: shop.token, tenantId: shop.tenantId, body: { status: "delivered" } });
    check("Cambiar pedido a entregado", delivered.status === 200);
    const invalid = await req("PUT", `/orders/${order.id}/status`, { token: shop.token, tenantId: shop.tenantId, body: { status: "pending" } });
    check("Transición de pedido inválida rechazada", invalid.status === 400, `HTTP ${invalid.status}`);
  }

  const reuseCoupon = await req("POST", `/p/${shopSubdomain}/orders`, {
    body: {
      items: [{ productId: shopProduct.id, quantity: 1 }],
      customerName: "Cliente Shop QA 2",
      customerPhone: "0991234568",
      couponCode,
      fulfillment: "delivery",
      address: "Calle QA 124",
      city: "Quito",
      paymentMethod: "cod",
    },
  });
  check("Cupón de un solo uso rechazado en segunda compra", replayStatus(reuseCoupon) === 400, `HTTP ${replayStatus(reuseCoupon)}`);

  // ─── FOOD ────────────────────────────────────────────────────────────────
  console.log(cyan("Food: menú, pedido público y cocina"));
  food = await register(FOOD_EMAIL, "food");
  check("Registro de cuenta Food", !!food.token && !!food.tenantId);

  const foodSettings = await req("PUT", "/food/settings", {
    token: food.token,
    tenantId: food.tenantId,
    body: {
      settings: {
        acceptingOrders: true,
        ordersWhenClosed: true,
        delivery: { enabled: true, fee: 1.5, minOrder: 0, note: "QA" },
        pickup: { enabled: true, note: "" },
        paymentMethods: ["cash", "transfer"],
      },
    },
  });
  check("Configurar restaurante abierto", foodSettings.status === 200);

  const foodCategory = await req("POST", "/food/categories", { token: food.token, tenantId: food.tenantId, body: { name: "Platos QA" } });
  const foodCategoryId = unwrap(foodCategory.data)?.id;
  check("Crear categoría de Food", (foodCategory.status === 201 || foodCategory.status === 200) && !!foodCategoryId);

  const foodProductRes = await req("POST", "/food/products", {
    token: food.token,
    tenantId: food.tenantId,
    body: { name: "Hamburguesa QA", description: "Prueba E2E", price: 8.5, isActive: true, categoryId: foodCategoryId },
  });
  foodProduct = unwrap(foodProductRes.data);
  check("Crear plato de Food", (foodProductRes.status === 201 || foodProductRes.status === 200) && !!foodProduct?.id);

  const foodMenu = await req("GET", "/food/menu", { token: food.token, tenantId: food.tenantId });
  check("Ver menú de Food", foodMenu.status === 200);

  const publicMenu = await req("GET", `/food/public/${food.slug}`);
  check("Menú público de Food", publicMenu.status === 200 && unwrap(publicMenu.data)?.restaurant?.slug === food.slug);

  const publicFoodOrder = await req("POST", `/food/public/${food.slug}/orders`, {
    body: {
      customerName: "Cliente Food QA",
      customerPhone: "0991234569",
      fulfillment: "pickup",
      paymentMethod: "cash",
      items: [{ productId: foodProduct.id, quantity: 2 }],
    },
  });
  const foodOrder = unwrap(publicFoodOrder.data);
  check("Pedido público de Food", publicFoodOrder.status === 201 || publicFoodOrder.status === 200, `HTTP ${publicFoodOrder.status} ${publicFoodOrder.text.slice(0, 200)}`);

  if (foodOrder?.id) {
    const kitchen = await req("GET", `/food/orders`, { token: food.token, tenantId: food.tenantId });
    check("Pedido visible en la cocina", kitchen.status === 200);
    for (const status of ["preparing", "ready", "delivered"]) {
      const upd = await req("PUT", `/food/orders/${foodOrder.id}`, { token: food.token, tenantId: food.tenantId, body: { status } });
      check(`Cocina: pasar pedido a ${status}`, upd.status === 200, `HTTP ${upd.status}`);
    }
    const tracking = await req("GET", `/food/public/${food.slug}/orders/${foodOrder.id}`);
    check("Cliente ve seguimiento entregado", tracking.status === 200 && unwrap(tracking.data)?.status === "delivered");
  }

  // ─── RBAC ────────────────────────────────────────────────────────────────
  console.log(cyan("RBAC: usuario viewer en un negocio ajeno"));
  employee = await register(EMPLOYEE_EMAIL, "shop");
  const viewerRole = await prisma.role.findFirst({ where: { name: "viewer", tenantId: null, isSystem: true }, select: { id: true } });
  must(viewerRole?.id, "no existe el rol viewer");

  const assign = await req("POST", "/users/admin/assign-tenant", {
    token: adminToken,
    body: { userId: employee.userId, tenantId: shop.tenantId, roleId: viewerRole.id },
  });
  check("Asignar empleado al negocio con rol viewer", assign.status === 200 || assign.status === 201, `HTTP ${assign.status} ${assign.text.slice(0, 200)}`);

  const employeeLogin = await login(EMPLOYEE_EMAIL);
  const employeeRead = await req("GET", "/products", { token: employeeLogin.token, tenantId: shop.tenantId });
  check("Viewer puede leer productos", employeeRead.status === 200);
  const employeeWrite = await req("POST", "/products", {
    token: employeeLogin.token,
    tenantId: shop.tenantId,
    body: { name: "Producto no permitido QA", price: 1, stock: 1 },
  });
  check("Viewer no puede crear productos (403)", employeeWrite.status === 403, `HTTP ${employeeWrite.status}`);

  const removeMember = await req("DELETE", `/users/admin/${employee.userId}/tenant/${shop.tenantId}`, { token: adminToken });
  check("Quitar al empleado del negocio", removeMember.status === 200);
  const afterRemove = await req("GET", "/products", { token: employeeLogin.token, tenantId: shop.tenantId });
  const afterList = unwrap(afterRemove.data) || [];
  check("Tras quitarlo no ve productos del negocio", afterRemove.status === 403 || !afterList.some((p) => p.id === shopProduct.id), `HTTP ${afterRemove.status}`);

  console.log(cyan("Resultado"));
  console.log(`  PASS: ${pass}`);
  console.log(`  FAIL: ${fail}`);
  if (failures.length) {
    console.log("  Fallos:");
    for (const f of failures) console.log("   - " + f);
    process.exitCode = 1;
  }
}

function replayStatus(result) {
  return result.status;
}

async function cleanup() {
  if (process.env.CLEANUP === "false") {
    console.log(yellow("Limpieza desactivada (CLEANUP=false)"));
    return;
  }
  const emails = [SHOP_EMAIL, FOOD_EMAIL, EMPLOYEE_EMAIL];
  const tenantIds = [shop?.tenantId, food?.tenantId, employee?.tenantId].filter(Boolean);
  try {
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
