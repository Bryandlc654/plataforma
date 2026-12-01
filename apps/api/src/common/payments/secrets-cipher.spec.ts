import { decryptSecret, encryptSecret, isEncryptedSecret } from "./secrets-cipher";

describe("secrets-cipher", () => {
  const env = { ...process.env };
  afterEach(() => {
    process.env = { ...env };
  });

  it("cifra y descifra (AES-GCM) sin dejar el valor en claro", () => {
    process.env.SECRETS_ENCRYPTION_KEY = "llave-dedicada";
    const enc = encryptSecret("mi-secret-de-paypal");
    expect(isEncryptedSecret(enc)).toBe(true);
    expect(enc).not.toContain("mi-secret");
    expect(decryptSecret(enc)).toBe("mi-secret-de-paypal");
    // IV aleatorio: dos cifrados del mismo valor son distintos.
    expect(encryptSecret("mi-secret-de-paypal")).not.toBe(enc);
  });

  it("lee valores antiguos en texto plano y no vuelve a cifrar lo ya cifrado", () => {
    process.env.SECRETS_ENCRYPTION_KEY = "k";
    expect(decryptSecret("  plano  ")).toBe("plano");
    const enc = encryptSecret("x");
    expect(encryptSecret(enc)).toBe(enc);
    expect(encryptSecret("")).toBe("");
    expect(decryptSecret(undefined)).toBe("");
  });

  it("sin SECRETS_ENCRYPTION_KEY usa JWT_SECRET, y al pasar a una llave dedicada sigue leyendo lo anterior", () => {
    delete process.env.SECRETS_ENCRYPTION_KEY;
    process.env.JWT_SECRET = "jwt";
    const enc = encryptSecret("token");
    process.env.SECRETS_ENCRYPTION_KEY = "nueva";
    expect(decryptSecret(enc)).toBe("token");
  });

  it("devuelve vacío si el valor fue alterado o la llave cambió", () => {
    process.env.SECRETS_ENCRYPTION_KEY = "a";
    delete process.env.JWT_SECRET;
    const enc = encryptSecret("token");
    process.env.SECRETS_ENCRYPTION_KEY = "b";
    expect(decryptSecret(enc)).toBe("");
    process.env.SECRETS_ENCRYPTION_KEY = "a";
    expect(decryptSecret(enc.slice(0, -4) + "AAAA")).toBe("");
  });
});
