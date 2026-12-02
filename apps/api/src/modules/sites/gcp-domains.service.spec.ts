import { GcpDomainsService, hostsFor, resourceId } from "./gcp-domains.service";
import { CustomDomainsService } from "./custom-domains.service";
import { VercelService } from "./vercel.service";

describe("hostsFor", () => {
  it("agrega www a un dominio raíz", () => {
    expect(hostsFor("rodriplast.com")).toEqual(["rodriplast.com", "www.rodriplast.com"]);
    expect(hostsFor("cliente.com.pe")).toEqual(["cliente.com.pe", "www.cliente.com.pe"]);
  });

  it("agrega el dominio raíz a una variante www", () => {
    expect(hostsFor("www.rodriplast.com")).toEqual(["www.rodriplast.com", "rodriplast.com"]);
  });

  it("no inventa www para subdominios", () => {
    expect(hostsFor("tienda.cliente.com")).toEqual(["tienda.cliente.com"]);
  });
});

describe("resourceId", () => {
  it("cumple el formato de Certificate Manager", () => {
    for (const host of ["rodriplast.com", "www.cliente.com.pe", `${"a".repeat(70)}.com`]) {
      const id = resourceId(host);
      expect(id).toMatch(/^[a-z][a-z0-9-]{0,61}[a-z0-9]$/);
      expect(id.length).toBeLessThanOrEqual(63);
    }
  });

  it("distingue dominios que se ven iguales al normalizar", () => {
    expect(resourceId("a-b.com")).not.toEqual(resourceId("a.b-com"));
  });
});

describe("CustomDomainsService", () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });
  const make = () => new CustomDomainsService(new GcpDomainsService(), new VercelService());

  it("usa Google Cloud cuando hay mapa de certificados", () => {
    delete process.env.DOMAIN_PROVIDER;
    process.env.GCP_CERT_MAP = "klibix-sites";
    process.env.DOMAIN_DNS_A = "34.1.2.3";
    delete process.env.DOMAIN_DNS_CNAME;
    const svc = make();
    expect(svc.provider.name).toBe("gcp");
    expect(svc.dnsTargets()).toEqual({ a: "34.1.2.3", wwwCname: null });
  });

  it("sigue con Vercel si no hay mapa de certificados", () => {
    delete process.env.DOMAIN_PROVIDER;
    delete process.env.GCP_CERT_MAP;
    delete process.env.DOMAIN_DNS_A;
    delete process.env.DOMAIN_DNS_CNAME;
    const svc = make();
    expect(svc.provider.name).toBe("vercel");
    expect(svc.dnsTargets()).toEqual({ a: "76.76.21.21", wwwCname: "cname.vercel-dns.com." });
  });

  it("DOMAIN_PROVIDER fuerza el proveedor", () => {
    process.env.DOMAIN_PROVIDER = "vercel";
    process.env.GCP_CERT_MAP = "klibix-sites";
    expect(make().provider.name).toBe("vercel");
  });
});
