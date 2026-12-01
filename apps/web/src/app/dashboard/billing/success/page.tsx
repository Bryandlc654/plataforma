"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

type Status = "checking" | "ok" | "error" | "info";

function BillingSuccessContent() {
  const searchParams = useSearchParams();
  const { hasHydrated, ensureSession } = useAuthStore();
  const [status, setStatus] = useState<Status>("checking");
  const [message, setMessage] = useState("");
  const [providerLabel, setProviderLabel] = useState("la pasarela");

  useEffect(() => {
    if (!hasHydrated) return;

    const provider = searchParams.get("provider");
    // PayPal vuelve con ?provider=paypal&invoice=...&token=<orderId>.
    // Payphone vuelve con ?id=<transactionId>&clientTransactionId=<invoiceId>.
    const payphoneId = searchParams.get("id");
    const payphoneClientTx = searchParams.get("clientTransactionId");
    const isPaypal = provider === "paypal";
    const isPayphone = !isPaypal && !!(payphoneId || payphoneClientTx);

    if (!isPaypal && !isPayphone) {
      setStatus("info");
      return;
    }

    const invoiceId = searchParams.get("invoice");
    const orderId = searchParams.get("token");
    if (isPaypal && (!invoiceId || !orderId)) {
      setStatus("error");
      setMessage("No se recibieron los datos del pago de PayPal.");
      return;
    }
    if (isPayphone && (!payphoneId || !payphoneClientTx)) {
      setStatus("error");
      setMessage("No se recibieron los datos del pago con tarjeta.");
      return;
    }

    let active = true;
    setStatus("checking");
    setProviderLabel(isPaypal ? "PayPal" : "Payphone");
    (async () => {
      const ok = await ensureSession();
      if (!active) return;
      if (!ok) {
        setStatus("error");
        setMessage("Tu sesión expiró. Inicia sesión y vuelve a intentarlo.");
        return;
      }
      try {
        if (isPaypal) {
          await api.post("/billing/paypal/capture-order", { invoiceId, orderId });
        } else {
          // Obligatorio: Payphone revierte el cobro si no se confirma en 5 minutos.
          await api.post("/billing/payphone/confirm", { id: Number(payphoneId), clientTransactionId: payphoneClientTx });
        }
        if (active) setStatus("ok");
      } catch (err: any) {
        if (!active) return;
        setStatus("error");
        setMessage(err.response?.data?.message || "No se pudo confirmar el pago.");
      }
    })();

    return () => {
      active = false;
    };
  }, [ensureSession, hasHydrated, searchParams]);

  return (
    <div className="p-6 max-w-lg mx-auto text-center">
      <div className="card p-8">
        {status === "checking" ? (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#f7f7f7]">
              <svg className="h-6 w-6 animate-spin text-[#8a8a8a]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
            <h1 className="text-lg font-bold text-[#303030] mb-2">Confirmando pago</h1>
            <p className="text-sm text-[#616161]">Estamos verificando el pago con {providerLabel}. No cierres esta ventana.</p>
          </>
        ) : status === "ok" ? (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-2xl text-green-600">✓</div>
            <h1 className="text-lg font-bold text-[#303030] mb-2">Pago confirmado</h1>
            <p className="text-sm text-[#616161] mb-6">
              {providerLabel} confirmó el pago y tu plan ya está activo.
            </p>
            <div className="flex flex-col items-center gap-3">
              <button type="button" onClick={() => { window.location.href = "/dashboard"; }} className="btn-primary text-sm inline-flex">Ir al panel</button>
              <button type="button" onClick={() => { window.location.href = "/dashboard/billing"; }} className="text-xs font-medium text-[#616161] hover:underline">Ver facturación</button>
            </div>
          </>
        ) : status === "error" ? (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-2xl text-red-600">!</div>
            <h1 className="text-lg font-bold text-[#303030] mb-2">No pudimos confirmar el pago</h1>
            <p className="text-sm text-[#616161] mb-6">{message || "Inténtalo de nuevo desde facturación."}</p>
            <Link href="/dashboard/billing" className="btn-primary text-sm inline-flex">Volver a facturación</Link>
          </>
        ) : (
          <>
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-2xl text-green-600">✓</div>
            <h1 className="text-lg font-bold text-[#303030] mb-2">Volviste del pago</h1>
            <p className="text-sm text-[#616161] mb-6">
              Si completaste el pago, revisa tu plan en Facturación. Si no se refleja, contáctanos con el comprobante del pago.
            </p>
            <Link href="/dashboard/billing" className="btn-primary text-sm inline-flex">Volver a facturación</Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function BillingSuccessPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#616161]">Cargando...</div>}>
      <BillingSuccessContent />
    </Suspense>
  );
}
