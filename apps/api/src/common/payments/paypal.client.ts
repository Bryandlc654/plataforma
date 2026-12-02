import { BadRequestException, Injectable, Logger } from "@nestjs/common";

export interface PaypalCredentials {
  mode: "sandbox" | "live";
  clientId: string;
  secret: string;
}

export interface PaypalCapture {
  /** Estado de la orden (COMPLETED si se cobró). */
  status: string;
  captureId: string | null;
  captureStatus: string;
  /** Monto cobrado en centavos (NaN si no vino). */
  amountCents: number;
  currency: string;
  referenceId: string | null;
  raw: any;
}

/**
 * Cliente REST de PayPal compartido por la plataforma (planes, dominios) y por las tiendas
 * de los owners. No sabe de quién son las credenciales: las recibe en cada llamada.
 */
@Injectable()
export class PaypalClient {
  private readonly logger = new Logger(PaypalClient.name);
  private tokenCache = new Map<string, { accessToken: string; expiresAt: number }>();

  apiBase(mode: string): string {
    return mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
  }

  async accessToken(creds: PaypalCredentials): Promise<string> {
    if (!creds.clientId || !creds.secret) {
      throw new BadRequestException("PayPal no está configurado (faltan Client ID o Secret).");
    }
    const cacheKey = `${creds.mode}:${creds.clientId}:${creds.secret.length}`;
    const cached = this.tokenCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.accessToken;

    const basic = Buffer.from(`${creds.clientId}:${creds.secret}`).toString("base64");
    const res = await fetch(`${this.apiBase(creds.mode)}/v1/oauth2/token`, {
      method: "POST",
      headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=client_credentials",
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json?.access_token) {
      throw new BadRequestException("No se pudo autenticar con PayPal. Verifica las credenciales (Client ID y Secret).");
    }
    const ttl = Math.max(60, Number(json.expires_in || 3600) - 60);
    this.tokenCache.set(cacheKey, { accessToken: json.access_token, expiresAt: Date.now() + ttl * 1000 });
    return json.access_token;
  }

  /** Crea una orden CAPTURE. Devuelve el id y la URL de aprobación (si PayPal la entrega). */
  async createOrder(
    creds: PaypalCredentials,
    opts: {
      referenceId: string;
      description: string;
      amountCents: number;
      currency: string;
      brandName?: string;
      returnUrl?: string;
      cancelUrl?: string;
      noShipping?: boolean;
    },
  ): Promise<{ id: string; approveUrl: string | null }> {
    const token = await this.accessToken(creds);
    const res = await fetch(`${this.apiBase(creds.mode)}/v2/checkout/orders`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: opts.referenceId,
            description: opts.description.slice(0, 127),
            amount: { currency_code: opts.currency, value: (opts.amountCents / 100).toFixed(2) },
          },
        ],
        application_context: {
          brand_name: (opts.brandName || "Tienda online").slice(0, 127),
          user_action: "PAY_NOW",
          ...(opts.noShipping ? { shipping_preference: "NO_SHIPPING" } : {}),
          ...(opts.returnUrl ? { return_url: opts.returnUrl } : {}),
          ...(opts.cancelUrl ? { cancel_url: opts.cancelUrl } : {}),
        },
      }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json?.id) {
      throw new BadRequestException(
        `PayPal no pudo crear la orden: ${json?.message || json?.error_description || `HTTP ${res.status}`}`,
      );
    }
    const approveUrl =
      (json.links || []).find((l: any) => l?.rel === "approve" || l?.rel === "payer-action")?.href || null;
    return { id: String(json.id), approveUrl };
  }

  /** Captura una orden aprobada. Lanza BadRequest si PayPal rechaza la captura. */
  async captureOrder(creds: PaypalCredentials, orderId: string): Promise<PaypalCapture> {
    const token = await this.accessToken(creds);
    const res = await fetch(`${this.apiBase(creds.mode)}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new BadRequestException(
        `PayPal rechazó el cobro: ${json?.message || json?.details?.[0]?.description || `HTTP ${res.status}`}`,
      );
    }
    const unit = json?.purchase_units?.[0];
    const capture = unit?.payments?.captures?.[0];
    return {
      status: String(json?.status || ""),
      captureId: capture?.id ? String(capture.id) : null,
      captureStatus: String(capture?.status || ""),
      amountCents: Math.round(Number(capture?.amount?.value) * 100),
      currency: String(capture?.amount?.currency_code || ""),
      referenceId: unit?.reference_id ? String(unit.reference_id) : null,
      raw: json,
    };
  }

  /** Reembolsa una captura completa. Nunca lanza: devuelve false y deja log para revisión manual. */
  async refundCapture(creds: PaypalCredentials, captureId: string, note?: string): Promise<boolean> {
    try {
      const token = await this.accessToken(creds);
      const res = await fetch(`${this.apiBase(creds.mode)}/v2/payments/captures/${encodeURIComponent(captureId)}/refund`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(note ? { note_to_payer: note.slice(0, 255) } : {}),
      });
      if (!res.ok) this.logger.error(`Reembolso PayPal falló (${captureId}): HTTP ${res.status}`);
      return res.ok;
    } catch (err: any) {
      this.logger.error(`Reembolso PayPal falló (${captureId}): ${err?.message}`);
      return false;
    }
  }
}
