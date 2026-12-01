import { Injectable, Logger } from "@nestjs/common";
import { CustomDomainProvider, DomainRegistration, DomainStatus } from "./custom-domain.provider";
import { GcpDomainsService } from "./gcp-domains.service";
import { VercelService } from "./vercel.service";

/** Registros DNS que el dominio del cliente debe tener para llegar a la plataforma. */
export interface DnsTargets {
  /** IP para el registro A del dominio raíz. */
  a: string;
  /** Destino del CNAME de www; null = usar también un registro A con la misma IP. */
  wwwCname: string | null;
}

/**
 * Punto único para los dominios propios de los clientes. Elige el proveedor con
 * DOMAIN_PROVIDER ("gcp" o "vercel"); si no se define, usa Google Cloud cuando
 * GCP_CERT_MAP está configurado y Vercel en caso contrario.
 */
@Injectable()
export class CustomDomainsService {
  private readonly logger = new Logger(CustomDomainsService.name);

  constructor(
    private readonly gcp: GcpDomainsService,
    private readonly vercel: VercelService,
  ) {}

  get provider(): CustomDomainProvider {
    const wanted = (process.env.DOMAIN_PROVIDER || "").trim().toLowerCase();
    if (wanted === "gcp") return this.gcp;
    if (wanted === "vercel") return this.vercel;
    return this.gcp.isConfigured ? this.gcp : this.vercel;
  }

  get isConfigured(): boolean {
    return this.provider.isConfigured;
  }

  addDomain(domain: string): Promise<DomainRegistration> {
    return this.provider.addDomain(domain);
  }

  removeDomain(domain: string): Promise<boolean> {
    return this.provider.removeDomain(domain);
  }

  getDomainStatus(domain: string): Promise<DomainStatus> {
    return this.provider.getDomainStatus(domain);
  }

  /** DNS que se configura en Hostinger al comprar un dominio y que se espera al verificarlo. */
  dnsTargets(): DnsTargets {
    const envA = (process.env.DOMAIN_DNS_A || "").trim();
    const envCname = (process.env.DOMAIN_DNS_CNAME || "").trim();
    if (this.provider.name === "vercel") {
      return { a: envA || "76.76.21.21", wwwCname: envCname || "cname.vercel-dns.com." };
    }
    // Google Cloud: todo apunta a la IP fija del balanceador.
    if (!envA) this.logger.warn("DOMAIN_DNS_A no está configurado: debe ser la IP fija del balanceador de Google Cloud.");
    return { a: envA, wwwCname: envCname || null };
  }
}
