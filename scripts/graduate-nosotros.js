/**
 * Pone el diseño nuevo de «Nosotros» en el sitio de Graduate (borrador; no publica).
 *
 * La web debe estar desplegada antes: las imágenes salen de apps/web/public.
 *
 *   node scripts/graduate-nosotros.js                    → simulación, no escribe nada
 *   node scripts/graduate-nosotros.js --apply            → cambia la página /nosotros
 *   node scripts/graduate-nosotros.js --apply --palette  → además pone los colores de la marca en TODO el sitio
 *
 * Antes de escribir guarda una copia de lo que reemplaza en logs/.
 */
const fs = require("fs");
const path = require("path");
const { tpl } = require("../seed-graduate.js");

const SUBDOMAIN = "graduate";
const IMG = "https://klibix.com/images/templates/graduate";
const PALETTE = { primary: "#2d2e81", secondary: "#fa7202", accent: "#21b1fe" };

const blocks = JSON.parse(JSON.stringify(tpl.pages.find((p) => p.path === "/nosotros").blocks));
const header = blocks.find((b) => b.type === "header").content;
// URL completa: así el publicador no añade otra vez el enlace del blog.
header.links.splice(3, 0, { label: "Blog", url: "https://www.graduate.ec/blog" });
blocks.find((b) => b.type === "clients").content.clients = [
  { image: `${IMG}/logo-coored.webp`, alt: "COORED" },
  { image: `${IMG}/logo-ministerio-trabajo.webp`, alt: "Ministerio del Trabajo" },
  { image: `${IMG}/logo-ministerio-educacion.webp`, alt: "Ministerio de Educación" },
];
Object.assign(blocks.find((b) => b.content.aboutStats).content, {
  mainImage: `${IMG}/nosotros-clase.webp`,
  secondaryImage: `${IMG}/nosotros-certificados.webp`,
});

module.exports = { blocks };

async function main() {
  const apply = process.argv.includes("--apply");
  const withPalette = process.argv.includes("--palette");
  require("dotenv").config();
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient();
  try {
    const site = await prisma.site.findUnique({
      where: { subdomain: SUBDOMAIN },
      include: { pages: { where: { path: "/nosotros" }, include: { blocks: { orderBy: { sortOrder: "asc" } } } } },
    });
    const page = site?.pages[0];
    if (!page) throw new Error(`No existe la página /nosotros en el sitio «${SUBDOMAIN}»`);

    const logo = page.blocks.find((b) => b.type === "header")?.content?.logoUrl;
    if (logo) header.logoUrl = logo;

    console.log(`Sitio: ${site.name} (${site.domain || site.subdomain})`);
    console.log(`Antes:   ${page.blocks.map((b) => b.type).join(", ")}`);
    console.log(`Después: ${blocks.map((b) => b.type).join(", ")}`);
    if (withPalette) console.log(`Colores de todo el sitio: ${JSON.stringify(PALETTE)}`);
    if (!apply) return console.log("Simulación: no se escribió nada. Usa --apply para guardar.");

    const backup = path.resolve(__dirname, `../logs/graduate-nosotros-${Date.now()}.json`);
    fs.writeFileSync(backup, JSON.stringify({ siteId: site.id, settings: site.settings, page }, null, 2));
    console.log(`Copia de seguridad: ${backup}`);

    await prisma.$transaction([
      prisma.pageBlock.deleteMany({ where: { sitePageId: page.id } }),
      prisma.pageBlock.createMany({ data: blocks.map((b) => ({ sitePageId: page.id, type: b.type, content: b.content, sortOrder: b.sortOrder })) }),
      ...(withPalette
        ? [prisma.site.update({ where: { id: site.id }, data: { settings: { ...(site.settings || {}), palette: { ...(site.settings?.palette || {}), ...PALETTE } } } })]
        : []),
    ]);
    console.log("Guardado en el borrador. Revísalo en el editor y publica el sitio.");
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
