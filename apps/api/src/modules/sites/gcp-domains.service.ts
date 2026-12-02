import { Injectable, Logger } from "@nestjs/common";
import { createHash } from "crypto";
import { CustomDomainProvider, DomainRegistration, DomainStatus } from "./custom-domain.provider";

const API = "https://certificatemanager.googleapis.com/v1";
const METADATA = "http://metadata.google.internal/computeMetadata/v1";

type GcpResult<T = any> = { ok: boolean; status: number; data: T };

/**
 * Dominios propios de los clientes en Google Cloud.
 *
 * El frontend corre en Cloud Run detrás de un balanceador HTTPS global cuyo proxy usa un
 * mapa de certificados (GCP_CERT_MAP). Por cada dominio se crea un certificado administrado
 * por Google (autorización por balanceador: basta con que el DNS apunte a la IP del
 * balanceador) y una entrada en el mapa que lo asocia al hostname.
 *
 * Cada hostname (rodriplast.com y www.rodriplast.com) lleva su propio certificado, para que
 * si el cliente solo configura uno de los dos, el otro no bloquee la emisión.
 *
 * Credenciales: en Cloud Run se usa la cuenta de servicio del servicio (servidor de
 * metadatos), que necesita roles/certificatemanager.editor. En local se puede definir
 * GCP_ACCESS_TOKEN (p. ej. `gcloud auth print-access-token`).
 */
@Injectable()
export class GcpDomainsService implements CustomDomainProvider {
  readonly name = "gcp" as const;
  private readonly logger = new Logger(GcpDomainsService.name);
  private token: { value: string; expiresAt: number } | null = null;
  private projectId: string | null = null;

  get certMap(): string {
    return (process.env.GCP_CERT_MAP || "").trim();
  }

  get isConfigured(): boolean {
    return Boolean(this.certMap);
  }

  async addDomain(domain: string): Promise<DomainRegistration> {
    if (!this.isConfigured) return notConfigured();
    try {
      const results = await Promise.all(hostsFor(domain).map((host) => this.ensureHost(host)));
      const failed = results.find((r) => r.error);
      if (failed) return { verified: false, error: failed.error };
      this.logger.log(`Dominio registrado en Certificate Manager: ${domain}`);
      return { verified: false, hosts: hostsFor(domain) };
    } catch (err: any) {
      this.logger.error(`addDomain ${domain}: ${err.message}`);
      return { error: { code: "gcp_request_failed", message: err.message } };
    }
  }

  async removeDomain(domain: string): Promise<boolean> {
    if (!this.isConfigured) return false;
    try {
      const results = await Promise.all(hostsFor(domain).map((host) => this.removeHost(host)));
      return results.every(Boolean);
    } catch (err: any) {
      this.logger.error(`removeDomain ${domain}: ${err.message}`);
      return false;
    }
  }

  async getDomainStatus(domain: string): Promise<DomainStatus> {
    if (!this.isConfigured) return notConfigured();
    try {
      const base = await this.base();
      const hosts = await Promise.all(
        hostsFor(domain).map(async (host) => {
          const res = await this.call("GET", `${base}/certificates/${resourceId(host)}`);
          if (res.status === 404) return { host, state: "NOT_REGISTERED" };
          if (!res.ok) return { host, state: "UNKNOWN", issue: errorMessage(res) };
          return { host, ...describeCertificate(res.data) };
        }),
      );
      const primary = hosts[0];
      return {
        verified: primary.state === "ACTIVE",
        misconfigured: Boolean((primary as any).misconfigured),
        state: primary.state,
        issue: (primary as any).issue,
        hosts,
      };
    } catch (err: any) {
      this.logger.error(`getDomainStatus ${domain}: ${err.message}`);
      return { error: { code: "gcp_request_failed", message: err.message } };
    }
  }

  // ---------------------------------------------------------------------------

  /** Crea (si no existen) el certificado del hostname y su entrada en el mapa. Idempotente. */
  private async ensureHost(host: string): Promise<DomainRegistration> {
    const base = await this.base();
    const id = resourceId(host);

    // Un certificado que falló (p. ej. el DNS tardó demasiado en apuntar aquí) no se reintenta
    // solo: se borra y se crea de nuevo.
    const existing = await this.call("GET", `${base}/certificates/${id}`);
    if (existing.ok && existing.data?.managed?.state === "FAILED") {
      this.logger.warn(`Certificado de ${host} en FAILED: se recrea.`);
      await this.removeHost(host);
    }

    const cert = await this.call("POST", `${base}/certificates?certificateId=${id}`, {
      description: `Sitio de cliente: ${host}`,
      labels: { app: "klibix", kind: "site-domain" },
      managed: { domains: [host] },
    });
    if (!cert.ok && cert.status !== 409) return { error: gcpError("certificate", cert) };
    if (cert.ok) await this.waitFor(cert.data);

    const entry = await this.call(
      "POST",
      `${base}/certificateMaps/${this.certMap}/certificateMapEntries?certificateMapEntryId=${id}`,
      {
        hostname: host,
        labels: { app: "klibix", kind: "site-domain" },
        certificates: [`${base.replace(`${API}/`, "")}/certificates/${id}`],
      },
    );
    if (!entry.ok && entry.status !== 409) return { error: gcpError("certificate_map_entry", entry) };
    if (entry.ok) await this.waitFor(entry.data);
    return {};
  }

  /** Borra la entrada del mapa y luego el certificado (no se puede borrar mientras está en uso). */
  private async removeHost(host: string): Promise<boolean> {
    const base = await this.base();
    const id = resourceId(host);

    const entry = await this.call("DELETE", `${base}/certificateMaps/${this.certMap}/certificateMapEntries/${id}`);
    if (!entry.ok && entry.status !== 404) {
      this.logger.warn(`No se pudo borrar la entrada del mapa de ${host}: ${errorMessage(entry)}`);
      return false;
    }
    if (entry.ok) await this.waitFor(entry.data);

    const cert = await this.call("DELETE", `${base}/certificates/${id}`);
    if (!cert.ok && cert.status !== 404) {
      this.logger.warn(`No se pudo borrar el certificado de ${host}: ${errorMessage(cert)}`);
      return false;
    }
    this.logger.log(`Dominio retirado de Certificate Manager: ${host}`);
    return true;
  }

  /** Espera (máx. ~20 s) a que termine una operación de larga duración. */
  private async waitFor(operation: any): Promise<void> {
    if (!operation?.name || operation.done) return;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const res = await this.call("GET", `${API}/${operation.name}`);
      if (!res.ok || res.data?.done) {
        if (res.data?.error) this.logger.warn(`Operación ${operation.name} falló: ${res.data.error.message}`);
        return;
      }
    }
    this.logger.warn(`La operación ${operation.name} sigue en curso; se continúa sin esperar.`);
  }

  private async base(): Promise<string> {
    return `${API}/projects/${await this.project()}/locations/global`;
  }

  private async project(): Promise<string> {
    if (this.projectId) return this.projectId;
    const fromEnv = (process.env.GCP_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || "").trim();
    if (fromEnv) return (this.projectId = fromEnv);
    const res = await fetch(`${METADATA}/project/project-id`, { headers: { "Metadata-Flavor": "Google" } });
    if (!res.ok) throw new Error("No se pudo obtener el proyecto de Google Cloud (define GCP_PROJECT_ID).");
    return (this.projectId = (await res.text()).trim());
  }

  private async accessToken(): Promise<string> {
    const manual = (process.env.GCP_ACCESS_TOKEN || "").trim();
    if (manual) return manual;
    if (this.token && this.token.expiresAt > Date.now() + 60_000) return this.token.value;
    const res = await fetch(`${METADATA}/instance/service-accounts/default/token`, {
      headers: { "Metadata-Flavor": "Google" },
    });
    if (!res.ok) throw new Error("No se pudo obtener un token de Google Cloud (¿corre fuera de Cloud Run? define GCP_ACCESS_TOKEN).");
    const data: any = await res.json();
    this.token = { value: data.access_token, expiresAt: Date.now() + Number(data.expires_in || 0) * 1000 };
    return this.token.value;
  }

  private async call(method: string, url: string, body?: unknown): Promise<GcpResult> {
    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${await this.accessToken()}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  }
}

// -----------------------------------------------------------------------------

function notConfigured() {
  return { error: { code: "not_configured", message: "GCP_CERT_MAP no está configurado" } };
}

function errorMessage(res: GcpResult): string {
  return res.data?.error?.message || `HTTP ${res.status}`;
}

function gcpError(what: string, res: GcpResult) {
  return { code: `gcp_${what}_failed`, message: errorMessage(res) };
}

/** Nombre válido para Certificate Manager (minúsculas, dígitos y guiones, máx. 63, empieza con letra). */
export function resourceId(host: string): string {
  const slug = host.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 52).replace(/-+$/, "");
  const hash = createHash("sha1").update(host.toLowerCase()).digest("hex").slice(0, 8);
  return `d-${slug}-${hash}`;
}

/** Sufijos de dos niveles comunes en la región (cliente.com.pe es un dominio raíz). */
const TWO_LEVEL_SUFFIXES = /\.(com|net|org|edu|gob|gov|co|nom)\.[a-z]{2}$/;

/** Hostnames que se sirven para un dominio: el dominio y, si es raíz, su variante www (y viceversa). */
export function hostsFor(domain: string): string[] {
  const d = domain.toLowerCase().trim();
  if (d.startsWith("www.")) return [d, d.slice(4)];
  const labels = d.split(".").length;
  const isApex = labels === 2 || (labels === 3 && TWO_LEVEL_SUFFIXES.test(d));
  return isApex ? [d, `www.${d}`] : [d];
}

function describeCertificate(cert: any): { state: string; misconfigured: boolean; issue?: string } {
  const managed = cert?.managed || {};
  const state: string = managed.state || "UNKNOWN";
  const attempts: any[] = managed.authorizationAttemptInfo || [];
  const failedAttempt = attempts.find((a) => a.state === "FAILED");
  const issue =
    failedAttempt?.details ||
    managed.provisioningIssue?.details ||
    (failedAttempt ? `Autorización fallida (${failedAttempt.failureReason})` : undefined);
  return {
    state,
    misconfigured: state === "FAILED" || failedAttempt?.failureReason === "CONFIG",
    issue,
  };
}
