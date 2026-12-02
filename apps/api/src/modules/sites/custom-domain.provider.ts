/**
 * Proveedor que sirve los dominios propios de los clientes (rodriplast.com, etc.):
 * los registra en el hosting del frontend y emite su certificado SSL.
 * Hay dos: Google Cloud (Certificate Manager detrás del balanceador) y Vercel.
 */
export interface DomainStatus {
  /** El dominio ya sirve con su certificado (listo para el cliente). */
  verified?: boolean;
  /** El proveedor detectó que el DNS no apunta a la plataforma. */
  misconfigured?: boolean;
  /** Estado crudo del proveedor (p. ej. PROVISIONING / ACTIVE / FAILED en Google Cloud). */
  state?: string;
  /** Motivo legible cuando algo falla. */
  issue?: string;
  error?: { code: string; message: string };
  /** Detalle por hostname (Google Cloud). */
  hosts?: unknown[];
}

export interface DomainRegistration {
  verified?: boolean;
  error?: { code: string; message: string };
  hosts?: string[];
}

export interface CustomDomainProvider {
  readonly name: "gcp" | "vercel";
  readonly isConfigured: boolean;
  addDomain(domain: string): Promise<DomainRegistration>;
  removeDomain(domain: string): Promise<boolean>;
  getDomainStatus(domain: string): Promise<DomainStatus>;
}
