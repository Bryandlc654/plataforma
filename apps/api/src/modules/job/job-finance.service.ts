import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { v4 as uuid } from "uuid";
import { PrismaService } from "../../prisma/prisma.service";
import { EmailService } from "../email/email.service";
import { PlatformService } from "../platform/platform.service";
import { PaypalClient } from "../../common/payments/paypal.client";
import { PayphoneClient } from "../../common/payments/payphone.client";
import { decryptSecret, encryptSecret } from "../../common/payments/secrets-cipher";
import { JobUser } from "./job.service";
import { commissionFor, jobMinimumWithdrawal, roundMoney } from "./job-finance-settings";

const num = (value: unknown): number => roundMoney(Number(value || 0));
const str = (value: unknown, max: number) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const last4 = (value: string) => value.replace(/\s+/g, "").slice(-4);

@Injectable()
export class JobFinanceService {
  private readonly logger = new Logger(JobFinanceService.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private platformService: PlatformService,
    private paypal: PaypalClient,
    private payphone: PayphoneClient,
    private email: EmailService,
  ) {}

  private getFrontendUrl(): string {
    return (
      this.configService.get<string>("FRONTEND_URL") ||
      this.configService.get<string>("NEXT_PUBLIC_APP_URL") ||
      "https://klibix.com"
    ).replace(/\/+$/, "");
  }

  private async requireProfile(userId: string) {
    const profile = await this.prisma.jobProfile.findUnique({
      where: { userId },
      include: { user: { select: { email: true } } },
    });
    if (!profile) throw new NotFoundException("Primero elige si vas a trabajar o a contratar.");
    return profile;
  }

  private async systemMessage(tx: any, conversationId: string | null | undefined, senderId: string, body: string) {
    if (!conversationId) return;
    await tx.jobMessage.create({ data: { conversationId, senderId, kind: "system", body } });
    await tx.jobConversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } });
  }

  // ─── Pagar un hito en garantía ─────────────────────────────────────────────

  async fundMilestone(user: JobUser, contractId: string, milestoneId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    const contract = await this.prisma.jobContract.findUnique({
      where: { id: String(contractId) },
      select: {
        id: true, clientId: true, freelancerId: true, conversationId: true, title: true, status: true, currency: true,
        freelancer: { select: { displayName: true, user: { select: { email: true } } } },
      },
    });
    if (!contract) throw new NotFoundException("Contrato no encontrado");
    if (contract.clientId !== profile.id) throw new ForbiddenException("Solo el cliente puede pagar los hitos.");
    if (!["active", "in_delivery"].includes(contract.status)) throw new ConflictException("El contrato debe estar activo para pagar hitos.");

    const milestone = await this.prisma.jobMilestone.findFirst({ where: { id: String(milestoneId), contractId: contract.id } });
    if (!milestone) throw new NotFoundException("Hito no encontrado");
    if (["funded", "released", "refunded", "refund_pending", "disputed"].includes(milestone.escrowStatus)) {
      throw new ConflictException("Este hito ya está pagado o en revisión.");
    }
    const provider = String(body?.provider || "");
    if (provider !== "paypal" && provider !== "payphone") throw new BadRequestException("Elige PayPal o Payphone.");
    const amount = num(milestone.amount);
    if (amount < 1) throw new BadRequestException("El monto del hito no es válido.");

    // Un nuevo intento reemplaza los intentos pendientes del mismo hito.
    await this.prisma.jobEscrowPayment.updateMany({
      where: { milestoneId: milestone.id, status: "pending" },
      data: { status: "failed" },
    });

    const paymentId = uuid();
    await this.prisma.jobEscrowPayment.create({
      data: {
        id: paymentId,
        milestoneId: milestone.id,
        contractId: contract.id,
        clientId: profile.id,
        provider,
        status: "pending",
        amount,
        currency: contract.currency || "USD",
        clientTransactionId: paymentId,
        metadata: { milestoneId: milestone.id, contractId: contract.id, provider } as any,
      },
    });
    await this.prisma.jobMilestone.update({ where: { id: milestone.id }, data: { escrowStatus: "pending" } });

    const frontend = this.getFrontendUrl();
    try {
      if (provider === "paypal") {
        const creds = await this.platformService.getPaypalCredentials();
        if (!creds.enabled || !creds.clientId || !creds.secret) throw new BadRequestException("PayPal no está configurado.");
        const order = await this.paypal.createOrder(creds, {
          referenceId: paymentId,
          description: `Hito ${milestone.title} - ${contract.title}`,
          amountCents: Math.round(amount * 100),
          currency: contract.currency || "USD",
          brandName: "Klibix Job",
          noShipping: true,
          returnUrl: `${frontend}/dashboard/job/contracts/${contract.id}?jobpay=paypal&payment=${paymentId}`,
          cancelUrl: `${frontend}/dashboard/job/contracts/${contract.id}?jobpay=cancel`,
        });
        if (!order.approveUrl) throw new BadRequestException("PayPal no devolvió el enlace de pago.");
        await this.prisma.jobEscrowPayment.update({
          where: { id: paymentId },
          data: {
            providerOrderId: order.id,
            metadata: { milestoneId: milestone.id, contractId: contract.id, provider, paypalOrderId: order.id } as any,
          },
        });
        return { provider, paymentUrl: order.approveUrl, paymentId, amount, currency: contract.currency || "USD" };
      }

      const payphone = await this.platformService.getPayphoneCredentials();
      if (!payphone.enabled || !payphone.token) throw new BadRequestException("Payphone no está configurado.");
      const prepared = await this.payphone.prepareButton({
        token: payphone.token,
        storeId: payphone.storeId || undefined,
        amountCents: Math.round(amount * 100),
        currency: contract.currency || "USD",
        clientTransactionId: paymentId,
        reference: `Hito ${milestone.title}`,
        responseUrl: `${frontend}/dashboard/job/contracts/${contract.id}`,
        cancellationUrl: `${frontend}/dashboard/job/contracts/${contract.id}?jobpay=cancel`,
      });
      await this.prisma.jobEscrowPayment.update({
        where: { id: paymentId },
        data: {
          metadata: { milestoneId: milestone.id, contractId: contract.id, provider, payphonePaymentId: prepared.paymentId } as any,
        },
      });
      return { provider, paymentUrl: prepared.paymentUrl, paymentId, amount, currency: contract.currency || "USD" };
    } catch (err: any) {
      await this.prisma.jobEscrowPayment.update({ where: { id: paymentId }, data: { status: "failed" } }).catch(() => undefined);
      await this.prisma.jobMilestone.update({ where: { id: milestone.id }, data: { escrowStatus: "unfunded" } }).catch(() => undefined);
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException("El servicio de pagos no está disponible en este momento.");
    }
  }

  async capturePaypal(user: JobUser, paymentId: string) {
    const profile = await this.requireProfile(user.id);
    const payment = await this.prisma.jobEscrowPayment.findUnique({
      where: { id: String(paymentId) },
      include: {
        milestone: { select: { id: true, title: true, escrowStatus: true } },
        contract: {
          select: {
            id: true, clientId: true, freelancerId: true, conversationId: true, title: true, currency: true,
            freelancer: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
      },
    });
    if (!payment) throw new NotFoundException("Pago no encontrado");
    if (payment.clientId !== profile.id) throw new ForbiddenException("Este pago no es tuyo.");
    if (payment.provider !== "paypal") throw new BadRequestException("Este pago no es de PayPal.");
    if (["paid", "released"].includes(payment.status)) return { processed: true, action: "already_processed" };
    if (payment.status !== "pending") throw new ConflictException("Este pago ya no está pendiente.");
    if (!payment.providerOrderId) throw new BadRequestException("Falta la orden de PayPal.");

    const creds = await this.platformService.getPaypalCredentials();
    if (!creds.clientId || !creds.secret) throw new BadRequestException("PayPal no está configurado.");
    const result = await this.paypal.captureOrder(creds, payment.providerOrderId);
    if (result.status !== "COMPLETED" || result.captureStatus !== "COMPLETED") {
      throw new BadRequestException("No se pudo confirmar el pago con PayPal.");
    }
    const expectedCents = Math.round(num(payment.amount) * 100);
    const referenceOk = !result.referenceId || result.referenceId === payment.id;
    if (!referenceOk || result.amountCents !== expectedCents || result.currency !== payment.currency) {
      if (result.captureId) await this.paypal.refundCapture(creds, result.captureId, "El monto no coincide con el hito.");
      await this.prisma.jobEscrowPayment.update({ where: { id: payment.id }, data: { status: "failed" } });
      await this.prisma.jobMilestone.update({ where: { id: payment.milestoneId }, data: { escrowStatus: "unfunded" } });
      throw new BadRequestException("El monto pagado no coincide con el hito; el pago fue reembolsado.");
    }

    return this.settlePayment(payment, {
      providerCaptureId: result.captureId,
      providerTransactionId: result.captureId,
      metadata: { paypalCaptureId: result.captureId },
    });
  }

  async confirmPayphone(user: JobUser, paymentId: string, body: any) {
    const profile = await this.requireProfile(user.id);
    const payment = await this.prisma.jobEscrowPayment.findUnique({
      where: { id: String(paymentId) },
      include: {
        milestone: { select: { id: true, title: true, escrowStatus: true } },
        contract: {
          select: {
            id: true, clientId: true, freelancerId: true, conversationId: true, title: true, currency: true,
            freelancer: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
      },
    });
    if (!payment) throw new NotFoundException("Pago no encontrado");
    if (payment.clientId !== profile.id) throw new ForbiddenException("Este pago no es tuyo.");
    if (payment.provider !== "payphone") throw new BadRequestException("Este pago no es de Payphone.");
    if (["paid", "released"].includes(payment.status)) return { processed: true, action: "already_processed" };
    if (payment.status !== "pending") throw new ConflictException("Este pago ya no está pendiente.");

    const txId = Number(body?.id ?? body?.transactionId);
    const clientTx = str(body?.clientTransactionId || payment.clientTransactionId, 100);
    if (!txId || clientTx !== payment.clientTransactionId) throw new BadRequestException("Faltan datos del pago de Payphone.");
    const creds = await this.platformService.getPayphoneCredentials();
    if (!creds.token) throw new BadRequestException("Payphone no está configurado.");
    const confirmed = await this.payphone.confirmButton(creds.token, txId, payment.clientTransactionId, Math.round(num(payment.amount) * 100));

    return this.settlePayment(payment, {
      providerCaptureId: null,
      providerTransactionId: confirmed.transactionId,
      metadata: { payphoneTransactionId: confirmed.transactionId, payphoneAuthorizationCode: confirmed.authorizationCode },
    });
  }

  private async settlePayment(payment: any, data: { providerCaptureId: string | null; providerTransactionId: string | null; metadata: Record<string, unknown> }) {
    const now = new Date();
    const processed = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.jobEscrowPayment.updateMany({
        where: { id: payment.id, status: "pending" },
        data: {
          status: "paid",
          paidAt: now,
          providerCaptureId: data.providerCaptureId,
          providerTransactionId: data.providerTransactionId,
          metadata: { ...((payment.metadata as any) || {}), ...data.metadata } as any,
        },
      });
      if (claimed.count === 0) return false;
      await tx.jobMilestone.update({ where: { id: payment.milestoneId }, data: { escrowStatus: "funded", fundedAt: now } });
      await this.systemMessage(
        tx,
        payment.contract.conversationId,
        payment.contract.clientId,
        `Hito "${payment.milestone.title}" pagado en garantía: ${payment.currency} ${num(payment.amount).toFixed(2)}.`,
      );
      return true;
    });
    if (!processed) return { processed: true, action: "already_processed" };

    try {
      const email = payment.contract.freelancer.user?.email;
      if (email) {
        await this.email.sendJobFinanceEmail({
          to: email,
          name: payment.contract.freelancer.displayName,
          kind: "escrow_funded",
          title: payment.contract.title,
          amount: `${payment.currency} ${num(payment.amount).toFixed(2)}`,
          contractId: payment.contract.id,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar el pago en garantía: ${err?.message || err}`);
    }
    return { processed: true, action: "funded", paymentId: payment.id };
  }

  // ─── Liberar / reembolsar un hito (lo usan entregas y disputas) ────────────

  async releaseMilestoneInternal(milestoneId: string, opts: { actorId: string }) {
    const milestone = await this.prisma.jobMilestone.findUnique({
      where: { id: String(milestoneId) },
      include: {
        contract: {
          select: {
            id: true, clientId: true, freelancerId: true, conversationId: true, title: true, currency: true,
            freelancer: { select: { displayName: true, user: { select: { email: true } } } },
            client: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
        payments: { where: { status: "paid" }, orderBy: { paidAt: "desc" }, take: 1 },
      },
    });
    if (!milestone) throw new NotFoundException("Hito no encontrado");
    if (milestone.escrowStatus === "released") return { already: true, fee: num(milestone.platformFee), net: num(milestone.netAmount) };
    if (!["funded", "disputed"].includes(milestone.escrowStatus)) {
      throw new ConflictException("El hito no tiene dinero en garantía.");
    }
    const payment = milestone.payments[0];
    if (!payment) throw new ConflictException("No hay un pago confirmado para este hito.");

    const amount = num(milestone.amount);
    const { fee, net } = commissionFor(amount);
    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.jobMilestone.updateMany({
        where: { id: milestone.id, escrowStatus: milestone.escrowStatus },
        data: { escrowStatus: "released", status: "completed", releasedAt: now, platformFee: fee, netAmount: net },
      });
      if (claimed.count === 0) return { already: true, fee, net };

      await tx.jobEscrowPayment.update({
        where: { id: payment.id },
        data: { status: "released", releasedAt: now, feeAmount: fee, netAmount: net },
      });
      await tx.jobWallet.upsert({
        where: { profileId: milestone.contract.freelancerId },
        create: { profileId: milestone.contract.freelancerId, availableBalance: net, currency: milestone.contract.currency || "USD" },
        update: { availableBalance: { increment: net } },
      });
      await tx.jobLedgerEntry.create({
        data: {
          profileId: milestone.contract.freelancerId,
          type: "milestone_release",
          amount: net,
          currency: milestone.contract.currency || "USD",
          description: `Hito liberado: ${milestone.title}`,
          contractId: milestone.contract.id,
          milestoneId: milestone.id,
          paymentId: payment.id,
        },
      });
      await this.systemMessage(
        tx,
        milestone.contract.conversationId,
        opts.actorId || milestone.contract.clientId,
        `Hito "${milestone.title}" aprobado. Se liberaron ${milestone.contract.currency} ${net.toFixed(2)} al freelancer (comisión ${milestone.contract.currency} ${fee.toFixed(2)}).`,
      );
      const pending = await tx.jobMilestone.count({
        where: { contractId: milestone.contract.id, escrowStatus: { notIn: ["released", "refunded"] } },
      });
      if (pending === 0) {
        await tx.jobContract.update({ where: { id: milestone.contract.id }, data: { status: "completed", completedAt: now } });
      }
      return { already: false, fee, net };
    });

    if (!result.already) {
      const contract = milestone.contract;
      try {
        if (contract.freelancer.user?.email) {
          await this.email.sendJobFinanceEmail({
            to: contract.freelancer.user.email,
            name: contract.freelancer.displayName,
            kind: "escrow_released",
            title: contract.title,
            amount: `${contract.currency} ${net.toFixed(2)}`,
            contractId: contract.id,
          });
        }
      } catch (err: any) {
        this.logger.warn(`No se pudo avisar la liberación: ${err?.message || err}`);
      }
    }
    return result;
  }

  async refundMilestoneInternal(milestoneId: string, opts: { actorId: string; reason?: string | null }) {
    const milestone = await this.prisma.jobMilestone.findUnique({
      where: { id: String(milestoneId) },
      include: {
        contract: {
          select: {
            id: true, clientId: true, freelancerId: true, conversationId: true, title: true, currency: true,
            client: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
        payments: { where: { status: { in: ["paid", "refund_pending"] } }, orderBy: { paidAt: "desc" }, take: 1 },
      },
    });
    if (!milestone) throw new NotFoundException("Hito no encontrado");
    if (milestone.escrowStatus === "refunded") return { already: true, automated: true };
    if (!["funded", "disputed", "refund_pending"].includes(milestone.escrowStatus)) {
      throw new ConflictException("El hito no tiene dinero en garantía para reembolsar.");
    }
    const payment = milestone.payments[0];
    if (!payment) throw new ConflictException("No hay un pago confirmado para este hito.");

    let automated = false;
    if (payment.provider === "paypal" && payment.providerCaptureId) {
      const creds = await this.platformService.getPaypalCredentials();
      if (creds.clientId && creds.secret) {
        automated = await this.paypal.refundCapture(creds, payment.providerCaptureId, opts.reason || "Reembolso de hito Klibix Job");
      }
    }
    const status = automated ? "refunded" : "refund_pending";
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.jobEscrowPayment.update({
        where: { id: payment.id },
        data: { status, refundedAt: automated ? now : null },
      });
      await tx.jobMilestone.update({
        where: { id: milestone.id },
        data: { escrowStatus: status, status: "pending" },
      });
      await this.systemMessage(
        tx,
        milestone.contract.conversationId,
        opts.actorId || milestone.contract.clientId,
        automated
          ? `Hito "${milestone.title}" reembolsado al cliente.`
          : `Hito "${milestone.title}" marcado para reembolso manual al cliente.`,
      );
    });

    try {
      if (milestone.contract.client.user?.email) {
        await this.email.sendJobFinanceEmail({
          to: milestone.contract.client.user.email,
          name: milestone.contract.client.displayName,
          kind: automated ? "escrow_refunded" : "escrow_refund_pending",
          title: milestone.contract.title,
          amount: `${milestone.contract.currency} ${num(milestone.amount).toFixed(2)}`,
          contractId: milestone.contract.id,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar el reembolso: ${err?.message || err}`);
    }

    return { already: false, automated, status };
  }

  async markPaymentRefunded(paymentId: string) {
    const payment = await this.prisma.jobEscrowPayment.findUnique({
      where: { id: String(paymentId) },
      include: { milestone: { select: { id: true, title: true } }, contract: { select: { id: true, conversationId: true, clientId: true } } },
    });
    if (!payment) throw new NotFoundException("Pago no encontrado");
    if (payment.status === "refunded") return { already: true };
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await tx.jobEscrowPayment.update({ where: { id: payment.id }, data: { status: "refunded", refundedAt: now } });
      await tx.jobMilestone.update({ where: { id: payment.milestoneId }, data: { escrowStatus: "refunded" } });
      await this.systemMessage(tx, payment.contract.conversationId, payment.contract.clientId, `Reembolso completado para el hito "${payment.milestone.title}".`);
    });
    return { already: false };
  }

  // ─── Saldo y retiros ───────────────────────────────────────────────────────

  private async walletOf(profileId: string, currency = "USD") {
    return this.prisma.jobWallet.upsert({
      where: { profileId },
      create: { profileId, availableBalance: 0, currency },
      update: {},
    });
  }

  async wallet(user: JobUser) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "freelancer") {
      return { availableBalance: 0, currency: "USD", ledger: [], withdrawals: [] };
    }
    const wallet = await this.walletOf(profile.id, "USD");
    const [ledger, withdrawals] = await Promise.all([
      this.prisma.jobLedgerEntry.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "desc" }, take: 100 }),
      this.prisma.jobWithdrawal.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "desc" }, take: 50 }),
    ]);
    return {
      availableBalance: num(wallet.availableBalance),
      currency: wallet.currency,
      ledger: ledger.map((e) => ({ ...e, amount: num(e.amount) })),
      withdrawals: withdrawals.map((w) => ({
        id: w.id,
        amount: num(w.amount),
        currency: w.currency,
        method: w.method,
        accountHint: w.accountHint,
        status: w.status,
        note: w.note,
        requestedAt: w.requestedAt,
        resolvedAt: w.resolvedAt,
      })),
    };
  }

  async requestWithdrawal(user: JobUser, body: any) {
    const profile = await this.requireProfile(user.id);
    if (profile.role !== "freelancer") throw new ForbiddenException("Solo los freelancers pueden retirar saldo.");
    const amount = roundMoney(Number(body?.amount));
    const minimum = jobMinimumWithdrawal();
    if (!Number.isFinite(amount) || amount < minimum) throw new BadRequestException(`El retiro mínimo es ${minimum}.`);
    const method = str(body?.method, 30);
    if (!method) throw new BadRequestException("Elige el método de retiro.");
    const account = String(body?.account || "").trim();
    if (account.length < 4 || account.length > 150) throw new BadRequestException("Escribe la cuenta o correo de destino.");

    const wallet = await this.walletOf(profile.id, "USD");
    const withdrawalId = uuid();
    await this.prisma.$transaction(async (tx) => {
      const debited = await tx.jobWallet.updateMany({
        where: { profileId: profile.id, availableBalance: { gte: amount } },
        data: { availableBalance: { decrement: amount } },
      });
      if (debited.count === 0) throw new BadRequestException("Saldo insuficiente para ese retiro.");
      await tx.jobWithdrawal.create({
        data: {
          id: withdrawalId,
          profileId: profile.id,
          amount,
          currency: wallet.currency || "USD",
          method,
          accountEncrypted: encryptSecret(account),
          accountHint: last4(account),
          status: "pending",
        },
      });
      await tx.jobLedgerEntry.create({
        data: {
          profileId: profile.id,
          type: "withdrawal_hold",
          amount: -amount,
          currency: wallet.currency || "USD",
          description: `Solicitud de retiro (${method})`,
          withdrawalId,
        },
      });
    });

    return { id: withdrawalId, amount, currency: wallet.currency || "USD", method, accountHint: last4(account), status: "pending" };
  }

  // ─── Administración financiera ─────────────────────────────────────────────

  async adminMetrics() {
    const [escrow, released, pendingWithdrawals, paidWithdrawals, activeContracts, completedContracts, openDisputes, reviews, gmv] =
      await Promise.all([
        this.prisma.jobMilestone.aggregate({ where: { escrowStatus: { in: ["funded", "disputed"] } }, _sum: { amount: true } }),
        this.prisma.jobEscrowPayment.aggregate({ where: { status: "released" }, _sum: { amount: true, feeAmount: true, netAmount: true } }),
        this.prisma.jobWithdrawal.aggregate({ where: { status: "pending" }, _sum: { amount: true }, _count: { _all: true } }),
        this.prisma.jobWithdrawal.aggregate({ where: { status: "paid" }, _sum: { amount: true } }),
        this.prisma.jobContract.count({ where: { status: { in: ["active", "in_delivery"] } } }),
        this.prisma.jobContract.count({ where: { status: "completed" } }),
        this.prisma.jobDispute.count({ where: { status: "open" } }),
        this.prisma.jobReview.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
        this.prisma.jobContract.aggregate({ where: { status: { in: ["active", "in_delivery", "completed"] } }, _sum: { totalAmount: true } }),
      ]);

    return {
      escrowHeld: num(escrow._sum.amount),
      releasedGross: num(released._sum.amount),
      commissionEarned: num(released._sum.feeAmount),
      releasedNet: num(released._sum.netAmount),
      pendingWithdrawals: num(pendingWithdrawals._sum.amount),
      pendingWithdrawalsCount: pendingWithdrawals._count._all || 0,
      paidWithdrawals: num(paidWithdrawals._sum.amount),
      activeContracts,
      completedContracts,
      openDisputes,
      ratingAverage: reviews._avg.rating ? Math.round(Number(reviews._avg.rating) * 10) / 10 : 0,
      reviewsCount: reviews._count._all || 0,
      gmv: num(gmv._sum.totalAmount),
    };
  }

  async adminPendingRefunds() {
    const rows = await this.prisma.jobEscrowPayment.findMany({
      where: { status: "refund_pending" },
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        milestone: { select: { id: true, title: true } },
        contract: {
          select: {
            id: true,
            title: true,
            client: { select: { displayName: true, user: { select: { email: true } } } },
          },
        },
      },
    });
    return rows.map((p) => ({
      id: p.id,
      amount: num(p.amount),
      currency: p.currency,
      provider: p.provider,
      createdAt: p.createdAt,
      milestone: { id: p.milestone.id, title: p.milestone.title },
      contract: {
        id: p.contract.id,
        title: p.contract.title,
        clientName: p.contract.client.displayName,
        clientEmail: p.contract.client.user?.email || null,
      },
    }));
  }

  async adminWithdrawals(status?: string) {    const filter = status && ["pending", "paid", "rejected", "cancelled"].includes(status) ? status : undefined;
    const rows = await this.prisma.jobWithdrawal.findMany({
      where: filter ? { status: filter } : undefined,
      orderBy: [{ status: "asc" }, { requestedAt: "desc" }],
      take: 200,
      include: { profile: { select: { displayName: true, user: { select: { email: true } } } } },
    });
    return rows.map((w) => ({
      id: w.id,
      amount: num(w.amount),
      currency: w.currency,
      method: w.method,
      account: decryptSecret(w.accountEncrypted),
      accountHint: w.accountHint,
      status: w.status,
      note: w.note,
      profile: { displayName: w.profile.displayName, email: w.profile.user?.email || null },
      requestedAt: w.requestedAt,
      resolvedAt: w.resolvedAt,
    }));
  }

  async resolveWithdrawal(adminUser: JobUser, id: string, body: any) {
    const action = String(body?.action || "");
    if (action !== "paid" && action !== "rejected") throw new BadRequestException("Elige pagar o rechazar el retiro.");
    const withdrawal = await this.prisma.jobWithdrawal.findUnique({
      where: { id: String(id) },
      include: { profile: { select: { id: true, displayName: true, user: { select: { email: true } } } } },
    });
    if (!withdrawal) throw new NotFoundException("Retiro no encontrado");
    if (withdrawal.status !== "pending") throw new ConflictException("Este retiro ya fue revisado.");
    const now = new Date();
    const note = str(body?.note, 500) || null;

    await this.prisma.$transaction(async (tx) => {
      await tx.jobWithdrawal.update({
        where: { id: withdrawal.id },
        data: { status: action, note, resolvedAt: now, resolvedById: adminUser.id },
      });
      if (action === "rejected") {
        await tx.jobWallet.update({
          where: { profileId: withdrawal.profileId },
          data: { availableBalance: { increment: num(withdrawal.amount) } },
        });
        await tx.jobLedgerEntry.create({
          data: {
            profileId: withdrawal.profileId,
            type: "withdrawal_refund",
            amount: num(withdrawal.amount),
            currency: withdrawal.currency,
            description: "Retiro rechazado: saldo devuelto",
            withdrawalId: withdrawal.id,
          },
        });
      }
    });

    try {
      if (withdrawal.profile.user?.email) {
        await this.email.sendJobFinanceEmail({
          to: withdrawal.profile.user.email,
          name: withdrawal.profile.displayName,
          kind: action === "paid" ? "withdrawal_paid" : "withdrawal_rejected",
          title: "Retiro de saldo",
          amount: `${withdrawal.currency} ${num(withdrawal.amount).toFixed(2)}`,
          contractId: null,
          note,
        });
      }
    } catch (err: any) {
      this.logger.warn(`No se pudo avisar el retiro: ${err?.message || err}`);
    }
    return { id: withdrawal.id, status: action };
  }
}
