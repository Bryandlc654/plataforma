#!/usr/bin/env node
/**
 * Compila las utilidades de Tailwind que usan el carrito, el checkout y las páginas de la tienda,
 * encerradas en `.ks-shop`, para que funcionen en plantillas que no cargan Tailwind.
 * Con --check falla si el archivo generado está desactualizado (lo usa la CI).
 */
const fs = require("fs");
const path = require("path");
const postcss = require("postcss");
const tailwind = require("tailwindcss");

const root = path.resolve(__dirname, "../../..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
const OUT = path.join(root, "apps/api/src/modules/publishing/shop-css.generated.ts");

// Solo el bloque del checkout: el resto de Urban Noir no se usa fuera de su plantilla.
const noir = read("packages/shared/src/templates/urban-noir-variants.ts");
const checkout = noir.slice(noir.indexOf('case "checkout"'), noir.indexOf('case "header"'));
const service = read("apps/api/src/modules/publishing/publishing.service.ts");
const cart = service.slice(service.indexOf("private cartButtonHtml("), service.indexOf("¿El checkout público acepta este método"));
if (checkout.length < 1000 || cart.length < 1000) throw new Error("No se encontró el marcado del checkout o del carrito");

const reset = `
.ks-shop *,.ks-shop *::before,.ks-shop *::after{box-sizing:border-box;border:0 solid #e5e7eb}
.ks-shop h1,.ks-shop h2,.ks-shop h3,.ks-shop p,.ks-shop fieldset,.ks-shop legend{margin:0;padding:0}
.ks-shop h1,.ks-shop h2,.ks-shop h3{font-size:inherit;font-weight:inherit;line-height:1.25;color:inherit}
.ks-shop button,.ks-shop input,.ks-shop select,.ks-shop textarea{font:inherit;color:inherit;margin:0;padding:0;background-color:transparent;width:auto}
.ks-shop button{cursor:pointer;background-image:none}
.ks-shop button:disabled{cursor:not-allowed;opacity:.5}
.ks-shop a{color:inherit}
.ks-shop img,.ks-shop svg{display:block}`;

(async () => {
  const { css } = await postcss([
    tailwind({
      content: [checkout, cart, read("apps/api/src/modules/publishing/shop-pages.ts")].map((raw) => ({ raw, extension: "html" })),
      important: ".ks-shop",
      corePlugins: { preflight: false },
    }),
  ]).process("@tailwind base;@tailwind utilities;", { from: undefined });
  const min = (reset + css)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/ ?([{};]) ?/g, "$1")
    .replace(/;}/g, "}")
    .trim();
  const out = `// ARCHIVO GENERADO por apps/api/scripts/build-shop-css.js — no editar.\nexport const SHOP_CSS = ${JSON.stringify(min)};\n`;
  if (process.argv.includes("--check")) {
    const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8").replace(/\r\n/g, "\n") : "";
    if (now !== out) {
      console.error("[shop-css] Desactualizado. Ejecuta: npm run build:shop-css -w apps/api");
      process.exit(1);
    }
    console.log("[shop-css] OK");
    return;
  }
  fs.writeFileSync(OUT, out);
  console.log(`[shop-css] ${(out.length / 1024).toFixed(1)} KB`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
