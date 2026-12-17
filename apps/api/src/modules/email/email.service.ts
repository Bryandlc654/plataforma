import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";
import { PlatformService } from "../platform/platform.service";

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/** Escapa texto que escribió un cliente o un vendedor antes de meterlo en el HTML de un correo. */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function paymentMethodLabel(method: string): string {
  if (method === "paypal") return "PayPal";
  if (method === "payphone") return "Payphone (tarjeta / saldo)";
  if (method === "cod") return "Pago contra entrega";
  if (method === "transfer") return "Transferencia bancaria";
  return escapeHtml(method || "—");
}

type TrialStage = "day1" | "day2" | "expired" | "expired3" | "expired7";

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(
    private configService: ConfigService,
    private platformService: PlatformService
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>("smtp.host"),
      port: this.configService.get<number>("smtp.port"),
      secure: this.configService.get<boolean>("smtp.secure") === true,
      auth: {
        user: this.configService.get<string>("smtp.user"),
        pass: this.configService.get<string>("smtp.password"),
      },
    });
  }

  async send(options: SendMailOptions) {
    try {
      const info = await this.transporter.sendMail({
        from: this.configService.get<string>("smtp.from"),
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });
      this.logger.log(`Email sent: ${info.messageId}`);
      return info;
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`);
      throw error;
    }
  }

  async sendOrderNotificationEmail(params: {
    to: string;
    customerName: string;
    siteName: string;
    orderId: string;
    orderUrl: string;
    total: string;
    discount?: string;
    deliveryFee?: string;
    fulfillment?: string | null;
    deliveryAddress?: string | null;
    currency?: string;
    paymentMethod: string;
    status: string;
    /** Datos de la cuenta de la tienda, si el pedido se paga por transferencia. */
    transferInstructions?: string;
    items: Array<{ name: string; quantity: number; price: number }>;
  }) {
    const e = escapeHtml;
    const paids = params.status === "paid";
    const isPickup = params.fulfillment === "pickup";
    const methodLabel = paymentMethodLabel(params.paymentMethod);
    const shortId = String(params.orderId).slice(0, 8).toUpperCase();
    const rows = this.orderRowsHtml(params);
    const deliveryHtml = params.deliveryAddress
      ? `<p style="color:#475569;font-size:14px;margin:16px 0 0;"><strong>${isPickup ? "Retiro" : "Entrega"}:</strong><br>${e(params.deliveryAddress).replace(/\n/g, "<br>")}</p>`
      : "";
    const transferHtml = !paids && params.paymentMethod === "transfer" && params.transferInstructions
      ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:16px;margin:16px 0 0;font-size:14px;"><strong>Datos para tu transferencia</strong><br>${e(params.transferInstructions).replace(/\n/g, "<br>")}<br><br>Usa <strong>${shortId}</strong> como referencia y envía el comprobante a la tienda.</div>`
      : "";
    const codHint = isPickup ? "pagas al retirar" : "pagas al recibir";

    await this.send({
      to: params.to,
      subject: paids
        ? `Pago confirmado · Pedido ${shortId} · ${params.siteName}`
        : `Pedido recibido · ${shortId} · ${params.siteName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
          <div style="background: ${paids ? "#16a34a" : "#2563EB"}; color: #fff; padding: 24px; border-radius: 8px 8px 0 0;">
            <h1 style="margin:0;font-size:20px;">${paids ? "✓ ¡Pago confirmado!" : "¡Recibimos tu pedido!"}</h1>
            <p style="margin:6px 0 0;opacity:.9;font-size:14px;">${e(params.siteName)}</p>
          </div>
          <div style="border:1px solid #e2e8f0; border-top:0; padding: 24px; border-radius: 0 0 8px 8px;">
            <p>Hola ${e(params.customerName || "cliente")},</p>
            ${paids ? `<p>Hemos recibido tu pago correctamente. Método: <strong>${methodLabel}</strong>.</p>` : `<p>Recibimos tu pedido. Forma de pago: <strong>${methodLabel}</strong>${params.paymentMethod === "cod" ? ` (${codHint})` : ""}.</p>`}
            <p style="color:#475569;font-size:14px;">Pedido <strong>#${shortId}</strong></p>
            <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
              <tbody>${rows}</tbody>
            </table>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-top:2px solid #0f172a">
              <strong>Total</strong>
              <strong style="font-size:18px;">${this.formatMoney(Number(params.total), params.currency)}</strong>
            </div>
            ${transferHtml}
            ${deliveryHtml}
            ${params.orderUrl ? `<a href="${e(params.orderUrl)}" style="display:inline-block;background:${paids ? "#16a34a" : "#2563EB"};color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;margin-top:16px;">Volver a la tienda</a>` : ""}
            <p style="color:#666;font-size:13px;margin-top:20px;">Si tienes dudas, responde este correo o contáctanos. Gracias por tu compra.</p>
          </div>
        </div>
      `,
    });
  }

  /** Invitación a un negocio: enlace para crear la cuenta (o entrar) y unirse. */
  async sendInvitationEmail(params: { to: string; tenantName: string; inviterName: string; roleLabel: string; token?: string }) {
    const e = escapeHtml;
    const url = params.token
      ? `${this.getFrontendUrl()}/invitacion?token=${encodeURIComponent(params.token)}`
      : `${this.getFrontendUrl()}/login`;
    const action = params.token ? "Aceptar invitación" : "Entrar a Klibix";
    const intro = params.token
      ? `${e(params.inviterName)} te invitó a unirte a <strong>${e(params.tenantName)}</strong> en Klibix como <strong>${e(params.roleLabel)}</strong>.`
      : `${e(params.inviterName)} te agregó a <strong>${e(params.tenantName)}</strong> en Klibix como <strong>${e(params.roleLabel)}</strong>. Ya puedes entrar con tu cuenta.`;
    await this.send({
      to: params.to,
      subject: params.token ? `Te invitaron a ${params.tenantName} en Klibix` : `Te agregaron a ${params.tenantName} en Klibix`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#1f1d3a;font-size:22px;">Te invitaron a ${e(params.tenantName)}</h1>
          <p>${intro}</p>
          <a href="${url}" style="display:inline-block;background:#f59e0b;color:#1f1d3a;font-weight:bold;padding:12px 24px;text-decoration:none;border-radius:8px;margin:16px 0;">${action}</a>
          ${params.token ? `<p style="color:#666;font-size:13px;">La invitación vence en 7 días. Si no esperabas este correo, puedes ignorarlo.</p>` : ""}
        </div>
      `,
    });
  }

  /** Klibix Job: resultado de la revisión de identidad o de una certificación. */
  async sendJobVerificationResultEmail(params: { to: string; name: string; kind: "identity" | "credential"; approved: boolean; note: string | null; title?: string }) {
    const e = escapeHtml;
    const what = params.kind === "identity" ? "tu identidad" : `tu certificación "${params.title || ""}"`;
    const subject = params.approved
      ? (params.kind === "identity" ? "Verificamos tu identidad en Klibix Job" : "Verificamos tu certificación en Klibix Job")
      : (params.kind === "identity" ? "No pudimos verificar tu identidad en Klibix Job" : "No pudimos verificar tu certificación en Klibix Job");
    const body = params.approved
      ? `<p>Revisamos ${e(what)} y quedó <strong>verificada</strong>. Ya aparece la insignia en tu perfil.</p>`
      : `<p>Revisamos ${e(what)} y no pudimos verificarla.</p><p><strong>Motivo:</strong> ${e(params.note || "")}</p><p>Corrige lo indicado y vuelve a enviarla desde tu panel.</p>`;
    await this.send({
      to: params.to,
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#1f1d3a;font-size:22px;">Hola${params.name ? ", " + e(params.name) : ""}</h1>
          ${body}
          <a href="${this.getFrontendUrl()}/dashboard/job/verification" style="display:inline-block;background:#f59e0b;color:#1f1d3a;font-weight:bold;padding:12px 24px;text-decoration:none;border-radius:8px;margin:16px 0;">Ir a mi verificación</a>
        </div>
      `,
    });
  }

  /** Klibix Job: aviso de mensaje nuevo en una conversación. */
  async sendJobNewMessageEmail(params: {
    to: string;
    name: string;
    senderName: string;
    projectTitle?: string | null;
    snippet: string;
    conversationId: string;
  }) {
    const e = escapeHtml;
    const context = params.projectTitle ? ` sobre "${e(params.projectTitle)}"` : "";
    await this.send({
      to: params.to,
      subject: `Nuevo mensaje de ${params.senderName} en Klibix Job`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#1f1d3a;font-size:22px;">Tienes un mensaje nuevo</h1>
          <p><strong>${e(params.senderName)}</strong> te escribió${context}:</p>
          <blockquote style="margin:16px 0;padding:12px 16px;background:#f8f8fb;border-left:3px solid #f59e0b;color:#333;">
            ${e(String(params.snippet || "").slice(0, 400))}
          </blockquote>
          <a href="${this.getFrontendUrl()}/dashboard/job/messages?c=${encodeURIComponent(params.conversationId)}" style="display:inline-block;background:#f59e0b;color:#1f1d3a;font-weight:bold;padding:12px 24px;text-decoration:none;border-radius:8px;margin:16px 0;">Responder en Klibix Job</a>
          <p style="color:#666;font-size:13px;">Por seguridad, mantén la conversación y el acuerdo dentro de la plataforma.</p>
        </div>
      `,
    });
  }

  /** Klibix Job: aviso sobre un contrato (enviado, activo, cancelado). */
  async sendJobContractEmail(params: {
    to: string;
    name: string;
    kind: "sent" | "active" | "accepted" | "cancelled";
    title: string;
    contractId: string;
    otherName?: string | null;
  }) {
    const e = escapeHtml;
    const subject =
      params.kind === "sent"
        ? `Tienes un contrato para revisar: ${params.title}`
        : params.kind === "active"
          ? `El contrato está activo: ${params.title}`
          : params.kind === "accepted"
            ? `${params.otherName || "La otra parte"} aceptó el contrato`
            : `Contrato cancelado: ${params.title}`;
    const message =
      params.kind === "sent"
        ? "Revisa el alcance, el monto y los hitos. Si estás de acuerdo, acéptalo dentro de Klibix Job."
        : params.kind === "active"
          ? "Ambas partes aceptaron. El contrato ya está activo y pueden empezar a trabajar."
          : params.kind === "accepted"
            ? "Falta tu aceptación para que el contrato quede activo."
            : "El contrato fue cancelado. Puedes seguir conversando en la plataforma.";
    await this.send({
      to: params.to,
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#1f1d3a;font-size:22px;">Hola${params.name ? ", " + e(params.name) : ""}</h1>
          <p>${e(message)}</p>
          <p style="color:#666;font-size:13px;"><strong>Contrato:</strong> ${e(params.title)}</p>
          <a href="${this.getFrontendUrl()}/dashboard/job/contracts/${encodeURIComponent(params.contractId)}" style="display:inline-block;background:#f59e0b;color:#1f1d3a;font-weight:bold;padding:12px 24px;text-decoration:none;border-radius:8px;margin:16px 0;">Ver contrato</a>
        </div>
      `,
    });
  }

  /** Klibix Job: avisos de pagos en garantía, liberaciones y retiros. */
  async sendJobFinanceEmail(params: {
    to: string;
    name: string;
    kind: "escrow_funded" | "escrow_released" | "escrow_refunded" | "escrow_refund_pending" | "withdrawal_paid" | "withdrawal_rejected";
    title: string;
    amount: string;
    contractId?: string | null;
    note?: string | null;
  }) {
    const e = escapeHtml;
    const subjects: Record<string, string> = {
      escrow_funded: `Pago en garantía recibido: ${params.title}`,
      escrow_released: `Se liberó el pago del hito: ${params.title}`,
      escrow_refunded: `Reembolso completado: ${params.title}`,
      escrow_refund_pending: `Reembolso en proceso: ${params.title}`,
      withdrawal_paid: "Tu retiro fue pagado",
      withdrawal_rejected: "Tu solicitud de retiro fue rechazada",
    };
    const messages: Record<string, string> = {
      escrow_funded: "El cliente depositó el dinero del hito. Está retenido por Klibix hasta que se apruebe la entrega.",
      escrow_released: "El cliente aprobó la entrega. El monto quedó disponible en tu saldo de Klibix Job.",
      escrow_refunded: "El dinero del hito fue reembolsado al cliente.",
      escrow_refund_pending: "El reembolso quedó pendiente. El equipo de Klibix lo procesará manualmente.",
      withdrawal_paid: "El equipo de Klibix realizó el pago de tu retiro.",
      withdrawal_rejected: "El retiro no se pudo completar y el monto volvió a tu saldo.",
    };
    const link = params.contractId
      ? `${this.getFrontendUrl()}/dashboard/job/contracts/${encodeURIComponent(params.contractId)}`
      : `${this.getFrontendUrl()}/dashboard/job/wallet`;
    await this.send({
      to: params.to,
      subject: subjects[params.kind] || "Novedad de pago en Klibix Job",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#1f1d3a;font-size:22px;">Hola${params.name ? ", " + e(params.name) : ""}</h1>
          <p>${e(messages[params.kind] || "Hay una novedad en tu cuenta de Klibix Job.")}</p>
          <p style="color:#666;font-size:13px;"><strong>Monto:</strong> ${e(params.amount)}</p>
          ${params.note ? `<p style="color:#666;font-size:13px;"><strong>Nota:</strong> ${e(params.note)}</p>` : ""}
          <a href="${link}" style="display:inline-block;background:#f59e0b;color:#1f1d3a;font-weight:bold;padding:12px 24px;text-decoration:none;border-radius:8px;margin:16px 0;">Ver en Klibix Job</a>
        </div>
      `,
    });
  }

  /** Klibix Job: avisos de entregas y aprobaciones. */
  async sendJobDeliveryEmail(params: {
    to: string;
    name: string;
    kind: "submitted" | "approved" | "auto_approved" | "changes";
    title: string;
    milestone: string;
    contractId: string;
  }) {
    const e = escapeHtml;
    const subject =
      params.kind === "submitted"
        ? `Nueva entrega para revisar: ${params.title}`
        : params.kind === "approved"
          ? `Entrega aprobada: ${params.title}`
          : params.kind === "auto_approved"
            ? `Entrega aprobada automáticamente: ${params.title}`
            : `Cambios solicitados en la entrega: ${params.title}`;
    const message =
      params.kind === "submitted"
        ? "El freelancer envió una entrega. Revísala, apruébala o pide cambios dentro de Klibix Job."
        : params.kind === "approved"
          ? "El cliente aprobó la entrega y el pago del hito fue liberado a tu saldo."
          : params.kind === "auto_approved"
            ? "Pasó el plazo de revisión sin cambios: la entrega se aprobó automáticamente y el pago fue liberado."
            : "El cliente pidió cambios en la entrega. Revisa la conversación y vuelve a entregar.";
    await this.send({
      to: params.to,
      subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#1f1d3a;font-size:22px;">Hola${params.name ? ", " + e(params.name) : ""}</h1>
          <p>${e(message)}</p>
          ${params.milestone ? `<p style="color:#666;font-size:13px;"><strong>Hito:</strong> ${e(params.milestone)}</p>` : ""}
          <a href="${this.getFrontendUrl()}/dashboard/job/contracts/${encodeURIComponent(params.contractId)}" style="display:inline-block;background:#f59e0b;color:#1f1d3a;font-weight:bold;padding:12px 24px;text-decoration:none;border-radius:8px;margin:16px 0;">Ver contrato</a>
        </div>
      `,
    });
  }

  /** Klibix Job: aviso de reseña recibida. */
  async sendJobReviewEmail(params: { to: string; name: string; fromName: string; rating: number; contractId: string }) {
    const e = escapeHtml;
    await this.send({
      to: params.to,
      subject: `Recibiste una reseña de ${params.fromName} en Klibix Job`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#1f1d3a;font-size:22px;">Hola${params.name ? ", " + e(params.name) : ""}</h1>
          <p><strong>${e(params.fromName)}</strong> calificó el contrato con <strong>${params.rating} de 5 estrellas</strong>.</p>
          <a href="${this.getFrontendUrl()}/dashboard/job/contracts/${encodeURIComponent(params.contractId)}" style="display:inline-block;background:#f59e0b;color:#1f1d3a;font-weight:bold;padding:12px 24px;text-decoration:none;border-radius:8px;margin:16px 0;">Ver contrato</a>
        </div>
      `,
    });
  }

  /** Klibix Job: aviso de disputa abierta o resuelta. */
  async sendJobDisputeEmail(params: {
    to: string;
    name: string;
    title: string;
    contractId: string;
    openedBy: string;
    reason: string;
    kind: "opened" | "resolved";
    resolution?: string | null;
  }) {
    const e = escapeHtml;
    await this.send({
      to: params.to,
      subject: params.kind === "opened" ? `Disputa abierta: ${params.title}` : `Disputa resuelta: ${params.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color:#1f1d3a;font-size:22px;">Hola${params.name ? ", " + e(params.name) : ""}</h1>
          ${params.kind === "opened"
            ? `<p><strong>${e(params.openedBy)}</strong> abrió una disputa en el contrato.</p><p><strong>Motivo:</strong> ${e(params.reason)}</p><p>El equipo de Klibix revisará la conversación y las entregas antes de decidir.</p>`
            : `<p>El equipo de Klibix resolvió la disputa.</p>${params.resolution ? `<p><strong>Decisión:</strong> ${e(params.resolution)}</p>` : ""}`}
          <a href="${this.getFrontendUrl()}/dashboard/job/contracts/${encodeURIComponent(params.contractId)}" style="display:inline-block;background:#f59e0b;color:#1f1d3a;font-weight:bold;padding:12px 24px;text-decoration:none;border-radius:8px;margin:16px 0;">Ver contrato</a>
        </div>
      `,
    });
  }

  /** Aviso al comprador: su pedido salió / está listo para retirar, o fue cancelado. */
  async sendOrderStatusEmail(params: {
    to: string;
    customerName: string;
    siteName: string;
    orderId: string;
    status: "shipped" | "cancelled";
    fulfillment?: string | null;
    paid: boolean;
    paymentMethod: string;
    trackingCode?: string | null;
  }) {
    const e = escapeHtml;
    const shortId = String(params.orderId).slice(0, 8).toUpperCase();
    const isPickup = params.fulfillment === "pickup";
    const cancelled = params.status === "cancelled";
    const title = cancelled ? "Tu pedido fue cancelado" : isPickup ? "¡Tu pedido está listo para retirar!" : "¡Tu pedido va en camino!";
    const color = cancelled ? "#dc2626" : "#2563EB";
    const body = cancelled
      ? `<p>La tienda canceló tu pedido <strong>#${shortId}</strong>.${params.paid ? " Como ya lo habías pagado, la tienda se comunicará contigo para la devolución." : ""}</p><p>Si no esperabas este cambio, responde este correo o escribe a la tienda.</p>`
      : `<p>Tu pedido <strong>#${shortId}</strong> ${isPickup ? "ya está listo. Puedes pasar a retirarlo." : "ya salió hacia tu dirección."}</p>${
          !isPickup && params.trackingCode
            ? `<p>Guía de envío: ${/^https?:\/\//i.test(params.trackingCode) ? `<a href="${e(params.trackingCode)}">${e(params.trackingCode)}</a>` : `<strong>${e(params.trackingCode)}</strong>`}</p>`
            : ""
        }${
          params.paid || params.paymentMethod === "transfer" ? "" : `<p>Recuerda: ${isPickup ? "pagas al retirar" : "pagas al recibir"} (${paymentMethodLabel(params.paymentMethod)}).</p>`
        }`;
    await this.send({
      to: params.to,
      subject: `${title} · Pedido ${shortId} · ${params.siteName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
          <div style="background:${color};color:#fff;padding:24px;border-radius:8px 8px 0 0;">
            <h1 style="margin:0;font-size:20px;">${title}</h1>
            <p style="margin:6px 0 0;opacity:.9;font-size:14px;">${e(params.siteName)}</p>
          </div>
          <div style="border:1px solid #e2e8f0;border-top:0;padding:24px;border-radius:0 0 8px 8px;">
            <p>Hola ${e(params.customerName || "cliente")},</p>
            ${body}
            <p style="color:#666;font-size:13px;margin-top:20px;">Gracias por tu compra.</p>
          </div>
        </div>
      `,
    });
  }

  /** Aviso al dueño de la tienda: entró un pedido (contra entrega) o se pagó uno en línea. */
  async sendNewOrderToMerchantEmail(params: {
    to: string;
    storeName: string;
    orderId: string;
    dashboardUrl: string;
    customerName: string;
    customerPhone?: string | null;
    customerEmail?: string | null;
    total: string;
    discount?: string;
    deliveryFee?: string;
    fulfillment?: string | null;
    deliveryAddress?: string | null;
    notes?: string | null;
    currency?: string;
    paymentMethod: string;
    paid: boolean;
    items: Array<{ name: string; quantity: number; price: number }>;
  }) {
    const e = escapeHtml;
    const shortId = String(params.orderId).slice(0, 8).toUpperCase();
    const total = this.formatMoney(Number(params.total), params.currency);
    const rows = this.orderRowsHtml(params);
    const line = (label: string, value?: string | null) =>
      value ? `<tr><td style="padding:4px 0;color:#64748b;width:110px;vertical-align:top">${label}</td><td style="padding:4px 0;color:#0f172a">${e(value).replace(/\n/g, "<br>")}</td></tr>` : "";
    const status = params.paid
      ? `Pagado con <strong>${paymentMethodLabel(params.paymentMethod)}</strong>`
      : params.paymentMethod === "transfer"
      ? `<strong>Transferencia bancaria</strong>: revisa que el dinero haya llegado antes de enviar el pedido`
      : `<strong>${paymentMethodLabel(params.paymentMethod)}</strong>: cobra al ${params.fulfillment === "pickup" ? "entregarlo en tienda" : "entregarlo"}`;

    await this.send({
      to: params.to,
      subject: `${params.paid ? "Nueva venta" : "Nuevo pedido"} #${shortId} · ${total} · ${params.storeName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
          <div style="background:#0f172a; color:#fff; padding: 24px; border-radius: 8px 8px 0 0;">
            <h1 style="margin:0;font-size:20px;">${params.paid ? "💰 ¡Nueva venta!" : "🛍️ ¡Nuevo pedido!"}</h1>
            <p style="margin:6px 0 0;opacity:.85;font-size:14px;">${e(params.storeName)} · Pedido #${shortId}</p>
          </div>
          <div style="border:1px solid #e2e8f0; border-top:0; padding: 24px; border-radius: 0 0 8px 8px;">
            <p style="margin:0 0 16px;">${status}.</p>
            <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:8px;">
              <tbody>
                ${line("Cliente", params.customerName)}
                ${line("Teléfono", params.customerPhone)}
                ${line("Correo", params.customerEmail)}
                ${line(params.fulfillment === "pickup" ? "Retiro" : "Entrega", params.deliveryAddress)}
                ${line("Notas", params.notes)}
              </tbody>
            </table>
            <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
              <tbody>${rows}</tbody>
            </table>
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-top:2px solid #0f172a">
              <strong>Total</strong>
              <strong style="font-size:18px;">${total}</strong>
            </div>
            <a href="${e(params.dashboardUrl)}" style="display:inline-block;background:#0f172a;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;margin-top:16px;">Ver pedido en el panel</a>
          </div>
        </div>
      `,
    });
  }

  /** Filas de productos, descuento y envío de un pedido (texto ya escapado). */
  private orderRowsHtml(params: { items: Array<{ name: string; quantity: number; price: number }>; discount?: string; deliveryFee?: string; fulfillment?: string | null; currency?: string }) {
    const rows = params.items
      .map(
        (i) => `<tr style="border-bottom:1px solid #e2e8f0">
          <td style="padding:10px 8px;color:#0f172a">${Number(i.quantity) || 0} × ${escapeHtml(i.name)}</td>
          <td style="padding:10px 8px;text-align:right;color:#0f172a">${this.formatMoney(i.price * i.quantity, params.currency)}</td>
        </tr>`
      )
      .join("");
    const discountRow = Number(params.discount || 0) > 0
      ? `<tr><td style="padding:8px;color:#16a34a">Descuento</td><td style="padding:8px;text-align:right;color:#16a34a">-${this.formatMoney(Number(params.discount), params.currency)}</td></tr>`
      : "";
    const fee = Number(params.deliveryFee || 0);
    const shippingRow = params.fulfillment === "delivery"
      ? `<tr><td style="padding:8px;color:#475569">Envío</td><td style="padding:8px;text-align:right;color:#475569">${fee > 0 ? this.formatMoney(fee, params.currency) : "Gratis"}</td></tr>`
      : "";
    return rows + discountRow + shippingRow;
  }

  private formatMoney(value: number, currency = "USD") {
    try {
      return new Intl.NumberFormat("es-US", { style: "currency", currency }).format(value);
    } catch {
      return `$${Number(value).toFixed(2)}`;
    }
  }

  private getFrontendUrl(): string {
    return this.configService.get<string>("FRONTEND_URL", "https://klibix.com");
  }

  get isConfigured(): boolean {
    const user = this.configService.get<string>("smtp.user");
    const pass = this.configService.get<string>("smtp.password");
    return Boolean(user && pass);
  }

  async sendVerificationEmail(to: string, code: string) {
    await this.send({
      to,
      subject: `${code} es tu código de acceso a Klibix`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #2563EB;">Tu código de acceso</h1>
          <p>Hola,</p>
          <p>Ingresa el siguiente código para continuar en la plataforma:</p>
          <div style="background: #f3f4f6; border-radius: 8px; padding: 20px; margin: 16px 0; text-align: center;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2563EB;">${code}</span>
          </div>
          <p style="color: #666; font-size: 14px;">Este código expirará en 15 minutos. Si no solicitaste este registro, ignora este mensaje.</p>
        </div>
      `,
    });
  }

  async sendWelcomeEmail(params: { to: string; name?: string; tenantName?: string }) {
    const branding = await this.getBranding();
    const frontend = this.getFrontendUrl();
    const safeName = this.escapeHtml(params.name || "hola");
    const tenantName = this.escapeHtml(params.tenantName || "tu negocio");

    const html = this.renderEmailLayout({
      branding,
      title: "Tu prueba de 3 días ha comenzado",
      body: `
        <p style="margin:0 0 14px">Hola ${safeName},</p>
        <p style="margin:0 0 14px">Tu cuenta de <strong>${tenantName}</strong> ya está lista. Durante los próximos 3 días puedes probar el editor, las plantillas y las herramientas para hacer crecer tu negocio.</p>
        <ul style="margin:0 0 18px;padding-left:18px">
          <li style="margin-bottom:6px">Crea tu sitio web con una plantilla profesional.</li>
          <li style="margin-bottom:6px">Publica y comparte tu enlace.</li>
          <li>Recibe leads y revisa tus estadísticas.</li>
        </ul>
        <p style="margin:0">Cuando quieras seguir después de la prueba, elige el plan que mejor se adapte a ti.</p>
      `,
      ctaLabel: "Ir a mi panel",
      ctaUrl: `${frontend}/dashboard`,
      secondaryLabel: "Ver planes",
      secondaryUrl: `${frontend}/dashboard/billing`,
    });

    await this.send({
      to: params.to,
      subject: "Te damos la bienvenida a Klibix: tu prueba de 3 días",
      html,
    });
  }

  async sendTrialCampaignEmail(params: {
    to: string;
    name?: string;
    tenantName?: string;
    stage: TrialStage;
  }) {
    const branding = await this.getBranding();
    const frontend = this.getFrontendUrl();
    const safeName = this.escapeHtml(params.name || "hola");
    const tenantName = this.escapeHtml(params.tenantName || "tu negocio");

    let subject = "";
    let title = "";
    let body = "";
    let ctaLabel = "";
    let ctaPath = "/dashboard/billing";
    let secondaryLabel: string | undefined;
    let secondaryPath: string | undefined;

    switch (params.stage) {
      case "day1":
        subject = "Tu prueba está activa: crea tu primer sitio";
        title = "Aprovecha tu prueba de 3 días";
        body = `<p style="margin:0 0 14px">Hola ${safeName},</p><p style="margin:0 0 14px">Ya llevas un día de prueba en <strong>${tenantName}</strong>. El siguiente paso es crear tu sitio web: elige una plantilla, personalízala y publícala en minutos.</p><p style="margin:0">Todo lo que construyas durante la prueba queda guardado.</p>`;
        ctaLabel = "Ir a mi panel";
        ctaPath = "/dashboard";
        secondaryLabel = "Ver planes";
        secondaryPath = "/dashboard/billing";
        break;
      case "day2":
        subject = "Tu prueba termina mañana";
        title = "Tu prueba termina mañana";
        body = `<p style="margin:0 0 14px">Hola ${safeName},</p><p style="margin:0 0 14px">Tu prueba de <strong>${tenantName}</strong> termina mañana. Elige un plan para mantener tu sitio, tus leads y tu panel activos sin interrupciones.</p><p style="margin:0">Puedes seguir desde donde lo dejaste.</p>`;
        ctaLabel = "Elegir un plan";
        ctaPath = "/dashboard/billing";
        secondaryLabel = "Ir a mi panel";
        secondaryPath = "/dashboard";
        break;
      case "expired":
        subject = "Tu prueba terminó: reactiva tu cuenta";
        title = "Tu prueba terminó";
        body = `<p style="margin:0 0 14px">Hola ${safeName},</p><p style="margin:0 0 14px">El panel de <strong>${tenantName}</strong> está en pausa. Tus datos y tu sitio siguen guardados; elige un plan para volver a entrar y retomarlo.</p>`;
        ctaLabel = "Reactivar cuenta";
        break;
      case "expired3":
        subject = "Tu sitio te está esperando";
        title = "Tu sitio te está esperando";
        body = `<p style="margin:0 0 14px">Hola ${safeName},</p><p style="margin:0 0 14px">Han pasado unos días desde que terminó tu prueba. Tu sitio y tus datos siguen guardados en <strong>${tenantName}</strong>. Elige un plan para retomarlo.</p>`;
        ctaLabel = "Elegir un plan";
        break;
      case "expired7":
        subject = "Últimos días para retomar tu proyecto";
        title = "No dejes tu proyecto a medias";
        body = `<p style="margin:0 0 14px">Hola ${safeName},</p><p style="margin:0 0 14px">Tu cuenta de <strong>${tenantName}</strong> sigue lista para reactivarse. Elige un plan hoy y vuelve a tu panel.</p>`;
        ctaLabel = "Reactivar cuenta";
        break;
    }

    const html = this.renderEmailLayout({
      branding,
      title,
      body,
      ctaLabel,
      ctaUrl: `${frontend}${ctaPath}`,
      secondaryLabel,
      secondaryUrl: secondaryPath ? `${frontend}${secondaryPath}` : undefined,
    });

    await this.send({ to: params.to, subject, html });
  }

  async sendPasswordResetEmail(to: string, token: string) {
    const resetUrl = `${this.getFrontendUrl()}/reset-password?token=${token}`;
    await this.send({
      to,
      subject: "Recupera tu contraseña de Klibix",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #2563EB;">Recuperación de contraseña</h1>
          <p>Has solicitado restablecer tu contraseña.</p>
          <p>Haz clic en el siguiente enlace para crear una nueva contraseña:</p>
          <a href="${resetUrl}" style="display: inline-block; background: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
            Restablecer contraseña
          </a>
          <p style="color: #666; font-size: 14px;">Este enlace expirará en 1 hora. Si no solicitaste este cambio, ignora este mensaje.</p>
        </div>
      `,
    });
  }

  private async getBranding() {
    try {
      return await this.platformService.getBranding();
    } catch {
      return { logoUrl: null, primaryColor: "#201b51", secondaryColor: "#f29200" };
    }
  }

  private resolveAssetUrl(url: string | null): string {
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    const base = process.env.PUBLIC_API_URL || process.env.API_URL || "";
    return base ? `${base}${url}` : url;
  }

  private contrastText(hex: string): string {
    const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#f29200";
    const channels = [1, 3, 5].map((index) => {
      const channel = parseInt(value.slice(index, index + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
    });
    const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    return luminance > 0.45 ? "#111827" : "#ffffff";
  }

  private escapeHtml(value: string): string {
    return String(value).replace(/[&<>"']/g, (char) => {
      const map: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return map[char] || char;
    });
  }

  private renderEmailLayout(opts: {
    branding: { logoUrl: string | null; primaryColor: string; secondaryColor: string };
    title: string;
    body: string;
    ctaLabel: string;
    ctaUrl: string;
    secondaryLabel?: string;
    secondaryUrl?: string;
  }): string {
    const primary = opts.branding.primaryColor || "#201b51";
    const secondary = opts.branding.secondaryColor || "#f29200";
    const onSecondary = this.contrastText(secondary);
    const logo = this.resolveAssetUrl(opts.branding.logoUrl);
    const brandHtml = logo
      ? `<img src="${logo}" alt="Klibix" style="display:block;max-height:42px;max-width:180px;margin:0 auto;border:0" />`
      : `<span style="font-size:20px;font-weight:800;color:${primary};letter-spacing:-0.02em">Klibix</span>`;
    const secondaryHtml =
      opts.secondaryUrl && opts.secondaryLabel
        ? `<div style="margin-top:14px"><a href="${opts.secondaryUrl}" style="color:${primary};font-size:13px;text-decoration:underline">${opts.secondaryLabel}</a></div>`
        : "";

    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${opts.title}</title>
<style>
  @media (max-width:600px) {
    .email-card { width: 100% !important; }
    .email-pad { padding-left: 20px !important; padding-right: 20px !important; }
    .email-title { font-size: 22px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#f4f4f7;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f4f7">
<tr><td style="padding:24px 12px">
<table role="presentation" class="email-card" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="height:6px;background:${secondary}"></td></tr>
<tr><td class="email-pad" style="padding:28px 32px 0;text-align:center">${brandHtml}</td></tr>
<tr><td class="email-pad" style="padding:22px 32px 0;text-align:center">
<h1 class="email-title" style="margin:0;font-size:26px;line-height:1.25;color:${primary}">${opts.title}</h1>
</td></tr>
<tr><td class="email-pad" style="padding:16px 32px 0;font-size:15px;line-height:1.65;color:#475569">${opts.body}</td></tr>
<tr><td class="email-pad" style="padding:26px 32px 34px;text-align:center">
<a href="${opts.ctaUrl}" style="display:inline-block;background:${secondary};color:${onSecondary};text-decoration:none;font-weight:700;font-size:15px;padding:14px 26px;border-radius:999px">${opts.ctaLabel}</a>
${secondaryHtml}
</td></tr>
<tr><td class="email-pad" style="padding:18px 32px;background:#f8fafc;text-align:center;font-size:12px;line-height:1.6;color:#94a3b8">
Klibix · ${new Date().getFullYear()}<br/>
Recibes este correo porque creaste una cuenta en Klibix.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  }
}
