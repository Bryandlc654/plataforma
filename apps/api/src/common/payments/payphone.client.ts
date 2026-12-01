import { BadRequestException, Injectable } from "@nestjs/common";

/** API del Botón de Pagos (redirección a la página de Payphone). Usado para cobrar planes. */
export const PAYPHONE_BUTTON_PREPARE_URL = "https://pay.payphonetodoesposible.com/api/button/Prepare";
export const PAYPHONE_BUTTON_CONFIRM_URL = "https://pay.payphonetodoesposible.com/api/button/V2/Confirm";
/** API de la Cajita de Pagos (embebida en el sitio). Usado por las tiendas y menús de los owners. */
export const PAYPHONE_BOX_CONFIRM_URL = "https://paymentbox.payphonetodoesposible.com/api/confirm";

export interface PayphoneConfirmation {
  transactionId: string;
  authorizationCode: string | null;
  transactionStatus: string;
  amountCents: number;
  raw: any;
}

/**
 * Cliente de Payphone. Payphone revierte automáticamente cualquier cobro que no se
 * confirme en 5 minutos, así que TODO flujo debe terminar llamando a `confirm*`.
 */
@Injectable()
export class PayphoneClient {
  /** Prepara un cobro con el Botón de Pagos y devuelve la URL a la que se redirige al cliente. */
  async prepareButton(opts: {
    token: string;
    storeId?: string;
    amountCents: number;
    currency?: string;
    clientTransactionId: string;
    reference: string;
    responseUrl: string;
    cancellationUrl: string;
  }): Promise<{ paymentUrl: string; paymentId: string | null }> {
    if (!opts.token) throw new BadRequestException("Payphone no está configurado");
    const res = await fetch(PAYPHONE_BUTTON_PREPARE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${opts.token}` },
      body: JSON.stringify({
        amount: opts.amountCents,
        amountWithoutTax: opts.amountCents,
        amountWithTax: 0,
        tax: 0,
        service: 0,
        tip: 0,
        currency: opts.currency || "USD",
        clientTransactionId: opts.clientTransactionId.slice(0, 50),
        reference: opts.reference.slice(0, 100),
        responseUrl: opts.responseUrl,
        cancellationUrl: opts.cancellationUrl,
        ...(opts.storeId ? { storeId: opts.storeId } : {}),
      }),
    });
    const data: any = await res.json().catch(() => ({}));
    const paymentUrl = data?.payWithCard || data?.payWithPayPhone || data?.paymentUrl;
    if (!res.ok || !paymentUrl) {
      throw new BadRequestException(data?.message || "No se pudo generar el enlace de pago de Payphone");
    }
    const paymentId = data?.paymentId ?? data?.transactionId ?? null;
    return { paymentUrl: String(paymentUrl), paymentId: paymentId != null ? String(paymentId) : null };
  }

  confirmButton(token: string, id: number, clientTxId: string, expectedCents: number) {
    return this.confirm(PAYPHONE_BUTTON_CONFIRM_URL, token, id, clientTxId, expectedCents);
  }

  confirmBox(token: string, id: number, clientTxId: string, expectedCents: number) {
    return this.confirm(PAYPHONE_BOX_CONFIRM_URL, token, id, clientTxId, expectedCents);
  }

  /**
   * Confirma la transacción con Payphone y verifica que sea la esperada: aprobada, del mismo
   * clientTransactionId y por el monto exacto. Lanza BadRequest en cualquier otro caso.
   */
  private async confirm(
    url: string,
    token: string,
    id: number,
    clientTxId: string,
    expectedCents: number,
  ): Promise<PayphoneConfirmation> {
    if (!token) throw new BadRequestException("Payphone no está configurado");
    if (!id || !clientTxId) throw new BadRequestException("Faltan datos del pago");
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id, clientTxId }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || json?.errorCode !== undefined) {
      throw new BadRequestException(json?.message || "Payphone no pudo confirmar la transacción");
    }

    const statusCode = Number(json?.statusCode);
    const transactionStatus = String(json?.transactionStatus || "");
    if (statusCode !== 3 || transactionStatus !== "Approved") {
      throw new BadRequestException(`El pago no fue aprobado (estado: ${transactionStatus || statusCode || "desconocido"})`);
    }

    // Debe ser la transacción de ESTE cobro, no otra aprobada del mismo comercio.
    const confirmedClientTx = String(json?.clientTransactionId ?? json?.clientTxId ?? "");
    if (!confirmedClientTx || confirmedClientTx !== clientTxId) {
      throw new BadRequestException("La transacción de Payphone no corresponde a este cobro");
    }

    const amountCents = Number(json?.amount);
    if (!Number.isFinite(amountCents) || amountCents !== expectedCents) {
      throw new BadRequestException("El monto confirmado por Payphone no coincide con el cobro");
    }

    return {
      transactionId: String(json?.transactionId ?? id),
      authorizationCode: json?.authorizationCode ? String(json.authorizationCode) : null,
      transactionStatus,
      amountCents,
      raw: json,
    };
  }
}
