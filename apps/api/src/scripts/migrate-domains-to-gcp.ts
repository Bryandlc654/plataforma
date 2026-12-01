/**
 * Migra los dominios propios de los clientes de Vercel a Google Cloud (Certificate Manager).
 *
 * Para cada sitio con dominio propio:
 *   1. Crea sus certificados y entradas en el mapa del balanceador (idempotente).
 *   2. Con --dns, si el dominio se compró por la plataforma (Hostinger), apunta su DNS a la IP
 *      del balanceador. Los dominios externos se listan para avisar al cliente.
 *
 * Google solo emite el certificado cuando el dominio ya resuelve a la IP del balanceador, así
 * que el paso 1 se puede correr antes del corte y el certificado sale solo cuando cambia el DNS.
 *
 * Uso (desde apps/api):
 *   local:     npx ts-node --transpile-only src/scripts/migrate-domains-to-gcp.ts [--dry-run] [--dns] [--status]
 *   Cloud Run: node apps/api/dist/scripts/migrate-domains-to-gcp.js (Job con la imagen de la API)
 *
 * Variables: DATABASE_URL, GCP_CERT_MAP, DOMAIN_DNS_A, GCP_PROJECT_ID,
 *            GCP_ACCESS_TOKEN (fuera de Cloud Run), HOSTINGER_API_TOKEN (para --dns).
 */
import * as dns from "dns";
import { PrismaClient } from "@prisma/client";
import { GcpDomainsService, hostsFor } from "../modules/sites/gcp-domains.service";
import { HostingerService } from "../modules/domains/hostinger.service";

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const WITH_DNS = args.has("--dns");
const STATUS_ONLY = args.has("--status");

async function resolveA(host: string): Promise<string[]> {
  try {
    return await dns.promises.resolve4(host);
  } catch {
    return [];
  }
}

async function main() {
  const gcp = new GcpDomainsService();
  if (!gcp.isConfigured) throw new Error("Define GCP_CERT_MAP (mapa de certificados del balanceador).");
  const lbIp = (process.env.DOMAIN_DNS_A || "").trim();
  if (!lbIp) throw new Error("Define DOMAIN_DNS_A (IP fija del balanceador).");

  const prisma = new PrismaClient();
  try {
    const sites = await prisma.site.findMany({
      where: { deletedAt: null, domain: { not: null } },
      select: { id: true, name: true, domain: true, tenantId: true },
      orderBy: { createdAt: "asc" },
    });
    const orders = await prisma.domainOrder.findMany({
      where: { status: "registered" },
      select: { domain: true },
    });
    const managed = new Set(orders.map((o) => o.domain.toLowerCase()));

    console.log(`\n${sites.length} sitio(s) con dominio propio · IP del balanceador ${lbIp}\n`);

    const hostinger = new HostingerService();
    const external: { domain: string; ips: string[] }[] = [];
    let failures = 0;

    for (const site of sites) {
      const domain = site.domain!.toLowerCase().trim();
      const apex = domain.startsWith("www.") ? domain.slice(4) : domain;
      const ips = await resolveA(domain);
      const isManaged = managed.has(domain) || managed.has(apex);
      const pointsHere = ips.includes(lbIp);
      const tag = `${domain.padEnd(36)} ${(isManaged ? "hostinger" : "externo").padEnd(10)} ${(ips.join(",") || "sin A").padEnd(18)}`;

      if (STATUS_ONLY) {
        const st = await gcp.getDomainStatus(domain);
        console.log(`${tag} ${st.error ? `error: ${st.error.message}` : `${st.state}${st.issue ? ` (${st.issue})` : ""}`}`);
        continue;
      }

      if (DRY_RUN) {
        console.log(`${tag} → crearía certificados para ${hostsFor(domain).join(", ")}`);
      } else {
        const res = await gcp.addDomain(domain);
        if (res.error) {
          failures++;
          console.log(`${tag} ✗ ${res.error.message}`);
        } else {
          console.log(`${tag} ✓ certificados: ${hostsFor(domain).join(", ")}`);
        }
      }

      if (pointsHere) continue;
      if (WITH_DNS && isManaged && hostinger.isConfigured) {
        if (DRY_RUN) {
          console.log(`   → cambiaría el DNS de ${apex} a ${lbIp}`);
        } else {
          try {
            await hostinger.setDnsRecords(apex, [
              { name: "@", type: "A", ttl: 3600, records: [{ content: lbIp }] },
              { name: "www", type: "A", ttl: 3600, records: [{ content: lbIp }] },
            ]);
            console.log(`   ✓ DNS de ${apex} → ${lbIp}`);
          } catch (err: any) {
            failures++;
            console.log(`   ✗ DNS de ${apex}: ${err?.message}`);
            external.push({ domain, ips });
          }
        }
      } else {
        external.push({ domain, ips });
      }
    }

    if (!STATUS_ONLY && external.length) {
      console.log(`\nDominios que todavía deben apuntar a ${lbIp} (registro A de @ y de www):`);
      for (const d of external) console.log(`  - ${d.domain}  (hoy: ${d.ips.join(", ") || "sin registro A"})`);
    }
    if (failures) {
      console.log(`\n${failures} error(es).`);
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
