"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import {
  CONTRACT_STATUS,
  DELIVERY_STATUS,
  DISPUTE_STATUS,
  ESCROW_STATUS,
  JobContract,
  JobDelivery,
  JobMilestone,
  dateLabel,
  dateTimeLabel,
  money,
  timeAgo,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";
const label = "mb-1 block text-[13px] font-medium text-[#303030]";
const input = "input-field";

interface MilestoneRow {
  title: string;
  amount: string;
  dueDate: string;
  status?: string;
}

function Stars({ rating }: { rating: number }) {
  const n = Math.max(0, Math.min(5, Math.round(rating)));
  return <span className="text-[#f29200]" aria-label={`${n} de 5 estrellas`}>{"★".repeat(n)}{"☆".repeat(5 - n)}</span>;
}

const errorMessage = (e: any, fallback: string) => e?.response?.data?.message || e?.message || fallback;

async function uploadDeliveryFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res: any = await api.post("/job/files?purpose=delivery", fd);
  return unwrap<{ id: string }>(res).id;
}

export default function JobContractDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const [contract, setContract] = useState<JobContract | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: "", scope: "", terms: "", totalAmount: "" });
  const [milestones, setMilestones] = useState<MilestoneRow[]>([]);
  const [showCancel, setShowCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const paymentHandled = useRef(false);
  const [deliveryFor, setDeliveryFor] = useState<string | null>(null);
  const [deliveryMessage, setDeliveryMessage] = useState("");
  const [deliveryFiles, setDeliveryFiles] = useState<File[]>([]);
  const [submittingDelivery, setSubmittingDelivery] = useState(false);
  const [approvingDelivery, setApprovingDelivery] = useState<string | null>(null);
  const [changesFor, setChangesFor] = useState<string | null>(null);
  const [changesNote, setChangesNote] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [showDispute, setShowDispute] = useState(false);
  const [disputeMilestone, setDisputeMilestone] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeDetails, setDisputeDetails] = useState("");
  const [savingDispute, setSavingDispute] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = unwrap<JobContract>(await api.get(`/job/contracts/${id}`));
      setContract(data);
      setError(null);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cargar el contrato."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(null), 5000);
  };

  // Vuelta desde PayPal/Payphone: confirma el pago y limpia la URL.
  useEffect(() => {
    if (paymentHandled.current) return;
    const params = new URLSearchParams(window.location.search);
    const jobpay = params.get("jobpay");
    const payphoneTx = params.get("id");
    const payphoneClientTx = params.get("clientTransactionId");
    if (!jobpay && !(payphoneTx && payphoneClientTx)) return;
    paymentHandled.current = true;
    (async () => {
      try {
        const cleanUrl = `/dashboard/job/contracts/${id}`;
        if (jobpay === "paypal") {
          const paymentId = params.get("payment");
          if (paymentId) await api.post(`/job/payments/${encodeURIComponent(paymentId)}/capture`);
          window.history.replaceState(null, "", cleanUrl);
          flash("Pago confirmado. El hito quedó en garantía.");
          await load();
        } else if (payphoneTx && payphoneClientTx) {
          await api.post(`/job/payments/${encodeURIComponent(payphoneClientTx)}/confirm`, { id: payphoneTx, clientTransactionId: payphoneClientTx });
          window.history.replaceState(null, "", cleanUrl);
          flash("Pago confirmado. El hito quedó en garantía.");
          await load();
        } else {
          window.history.replaceState(null, "", cleanUrl);
        }
      } catch (err: any) {
        window.history.replaceState(null, "", `/dashboard/job/contracts/${id}`);
        setError(errorMessage(err, "No pudimos confirmar el pago."));
      }
    })();
  }, [id, load]);

  const startEdit = () => {
    if (!contract) return;
    setForm({
      title: contract.title,
      scope: contract.scope,
      terms: contract.terms || "",
      totalAmount: String(contract.totalAmount),
    });
    setMilestones(contract.milestones.map((m) => ({ title: m.title, amount: String(m.amount), dueDate: m.dueDate ? m.dueDate.slice(0, 10) : "" })));
    setEditing(true);
    setShowCancel(false);
  };

  const total = Number(form.totalAmount) || 0;
  const sum = milestones.reduce((acc, m) => acc + (Number(m.amount) || 0), 0);
  const sumOk = total > 0 && Math.abs(sum - total) <= 0.01;

  const addMilestone = () => setMilestones((m) => [...m, { title: "", amount: "", dueDate: "" }]);
  const removeMilestone = (i: number) => setMilestones((m) => m.filter((_, idx) => idx !== i));
  const updateMilestone = (i: number, patch: Partial<MilestoneRow>) =>
    setMilestones((m) => m.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract) return;
    if (!sumOk) return setError("La suma de los hitos debe ser igual al monto total.");
    setBusy("edit");
    setError(null);
    try {
      await api.put(`/job/contracts/${contract.id}`, {
        title: form.title,
        scope: form.scope,
        terms: form.terms,
        totalAmount: total,
        milestones: milestones.map((m) => ({ title: m.title, amount: Number(m.amount), dueDate: m.dueDate || undefined })),
      });
      setEditing(false);
      flash("Contrato actualizado. Se creó una nueva versión.");
      await load();
    } catch (err: any) {
      setError(errorMessage(err, "No pudimos guardar los cambios."));
    } finally {
      setBusy(null);
    }
  };

  const sendContract = async () => {
    if (!contract) return;
    setBusy("send");
    try {
      await api.post(`/job/contracts/${contract.id}/send`);
      flash("Contrato enviado. La otra parte recibirá un aviso.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos enviar el contrato."));
    } finally {
      setBusy(null);
    }
  };

  const acceptContract = async () => {
    if (!contract) return;
    setBusy("accept");
    try {
      await api.post(`/job/contracts/${contract.id}/accept`);
      flash("Aceptaste esta versión del contrato.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos aceptar el contrato."));
    } finally {
      setBusy(null);
    }
  };

  const cancelContract = async () => {
    if (!contract) return;
    setBusy("cancel");
    try {
      await api.post(`/job/contracts/${contract.id}/cancel`, { reason: cancelReason });
      setShowCancel(false);
      setCancelReason("");
      flash("Contrato cancelado.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cancelar el contrato."));
    } finally {
      setBusy(null);
    }
  };

  const setStatus = async (status: "in_delivery" | "completed") => {
    if (!contract) return;
    setBusy(status);
    try {
      await api.post(`/job/contracts/${contract.id}/status`, { status });
      flash(status === "completed" ? "Contrato completado." : "El contrato pasó a entrega.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cambiar el estado."));
    } finally {
      setBusy(null);
    }
  };

  const downloadPdf = async () => {
    if (!contract) return;
    setBusy("pdf");
    try {
      const res: any = await api.get(`/job/contracts/${contract.id}/pdf`, { responseType: "blob" });
      const blob: Blob = res instanceof Blob ? res : new Blob([res]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `contrato-${contract.id.slice(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos descargar el PDF."));
    } finally {
      setBusy(null);
    }
  };

  const downloadAttachment = async (fileId: string, name: string | null) => {
    try {
      const res: any = await api.get(`/job/files/${encodeURIComponent(fileId)}`, { responseType: "blob" });
      const blob: Blob = res instanceof Blob ? res : new Blob([res]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name || "adjunto";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos descargar el archivo."));
    }
  };

  const fundMilestone = async (milestoneId: string, provider: "paypal" | "payphone") => {
    if (!contract) return;
    setBusy(`pay:${milestoneId}:${provider}`);
    setError(null);
    try {
      const res: any = await api.post(`/job/contracts/${contract.id}/milestones/${milestoneId}/pay`, { provider });
      const data = unwrap<{ paymentUrl?: string }>(res);
      if (!data.paymentUrl) throw new Error("No se pudo generar el enlace de pago.");
      window.location.href = data.paymentUrl;
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos iniciar el pago del hito."));
    } finally {
      setBusy(null);
    }
  };

  const submitDelivery = async (milestoneId: string) => {
    if (!contract) return;
    if (!deliveryMessage.trim() && deliveryFiles.length === 0) return setError("Adjunta los archivos o explica la entrega.");
    setSubmittingDelivery(true);
    setError(null);
    try {
      const attachmentIds = await Promise.all(deliveryFiles.slice(0, 5).map(uploadDeliveryFile));
      await api.post(`/job/milestones/${milestoneId}/deliveries`, { message: deliveryMessage, attachmentIds });
      setDeliveryFor(null);
      setDeliveryMessage("");
      setDeliveryFiles([]);
      flash("Entrega enviada. El cliente tiene un plazo para revisarla.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos enviar la entrega."));
    } finally {
      setSubmittingDelivery(false);
    }
  };

  const approveDelivery = async (deliveryId: string) => {
    setApprovingDelivery(deliveryId);
    setError(null);
    try {
      await api.post(`/job/deliveries/${deliveryId}/approve`);
      flash("Entrega aprobada y pago liberado al freelancer.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos aprobar la entrega."));
    } finally {
      setApprovingDelivery(null);
    }
  };

  const requestChanges = async (deliveryId: string) => {
    if (!changesNote.trim()) return setError("Escribe qué cambios necesitas.");
    setApprovingDelivery(deliveryId);
    setError(null);
    try {
      await api.post(`/job/deliveries/${deliveryId}/request-changes`, { message: changesNote });
      setChangesFor(null);
      setChangesNote("");
      flash("Pedido de cambios enviado.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos pedir los cambios."));
    } finally {
      setApprovingDelivery(null);
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract) return;
    setSavingReview(true);
    setError(null);
    try {
      await api.post(`/job/contracts/${contract.id}/reviews`, { rating: Number(reviewRating), comment: reviewComment });
      setReviewComment("");
      flash("Gracias por tu reseña.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos guardar tu reseña."));
    } finally {
      setSavingReview(false);
    }
  };

  const openDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract) return;
    if (disputeReason.trim().length < 5) return setError("Escribe el motivo de la disputa.");
    if (!disputeMilestone) return setError("Elige el hito en garantía.");
    setSavingDispute(true);
    setError(null);
    try {
      await api.post(`/job/contracts/${contract.id}/disputes`, {
        reason: disputeReason,
        details: disputeDetails,
        milestoneId: disputeMilestone || undefined,
      });
      setShowDispute(false);
      setDisputeReason("");
      setDisputeDetails("");
      setDisputeMilestone("");
      flash("Disputa abierta. El equipo de Klibix la revisará.");
      await load();
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos abrir la disputa."));
    } finally {
      setSavingDispute(false);
    }
  };

  if (loading) {
    return <main className="mx-auto w-full max-w-[1000px] p-4 sm:p-6"><div className={`${card} h-72 animate-pulse`} /></main>;
  }

  if (!contract) {
    return (
      <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
        <div className={`${card} p-6 text-[13px] text-[#8e0b21]`}>{error || "Contrato no encontrado."}</div>
        <Link href="/dashboard/job/contracts" className="btn-secondary mt-4 inline-flex">Volver a contratos</Link>
      </main>
    );
  }

  const st = CONTRACT_STATUS[contract.status] || CONTRACT_STATUS.draft;

  return (
    <main className="mx-auto w-full max-w-[1000px] p-4 sm:p-6">
      <div className="mb-4">
        <Link href="/dashboard/job/contracts" className="text-[13px] font-medium text-[#005bd3] hover:underline">← Contratos</Link>
      </div>

      {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">{notice}</div>}
      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>}

      <section className={`${card} p-5 sm:p-6`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[22px] font-semibold leading-tight text-[#303030]">{contract.title}</h1>
              <span className={`badge ${st.badge}`}>{st.label}</span>
              <span className="badge">Versión {contract.version}</span>
            </div>
            <p className="mt-1 text-[13px] text-[#616161]">
              Con {contract.other.displayName}
              {contract.project ? <> · <Link href={`/dashboard/job/projects/${contract.project.id}`} className="text-[#005bd3] hover:underline">{contract.project.title}</Link></> : null}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-[#303030]">
              <p><span className="font-medium">Monto total:</span> {money(contract.totalAmount, contract.currency)}</p>
              <p><span className="font-medium">Creado:</span> {dateLabel(contract.createdAt)}</p>
              <p><span className="font-medium">Actualizado:</span> {timeAgo(contract.updatedAt)}</p>
            </div>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-2 sm:justify-end">
            <button type="button" onClick={downloadPdf} disabled={busy === "pdf"} className="btn-secondary text-[13px] disabled:opacity-60">
              {busy === "pdf" ? "Generando..." : "Descargar PDF"}
            </button>
            {!contract.viewerIsAdmin && contract.status === "draft" && (
              <>
                <button type="button" onClick={startEdit} className="btn-secondary text-[13px]">Editar</button>
                <button type="button" onClick={sendContract} disabled={busy === "send"} className="btn-primary text-[13px] disabled:opacity-60">
                  {busy === "send" ? "Enviando..." : "Enviar contrato"}
                </button>
              </>
            )}
            {!contract.viewerIsAdmin && contract.status === "sent" && contract.canAccept && (
              <button type="button" onClick={acceptContract} disabled={busy === "accept"} className="btn-primary text-[13px] disabled:opacity-60">
                {busy === "accept" ? "Aceptando..." : `Aceptar versión ${contract.version}`}
              </button>
            )}
            {!contract.viewerIsAdmin && contract.status === "active" && (
              <button type="button" onClick={() => setStatus("in_delivery")} disabled={busy === "in_delivery"} className="btn-secondary text-[13px] disabled:opacity-60">
                {busy === "in_delivery" ? "Guardando..." : "Pasar a entrega"}
              </button>
            )}
            {!contract.viewerIsAdmin && ["active", "in_delivery"].includes(contract.status) && (
              <button type="button" onClick={() => setStatus("completed")} disabled={busy === "completed"} className="btn-primary text-[13px] disabled:opacity-60">
                {busy === "completed" ? "Guardando..." : "Marcar completado"}
              </button>
            )}
          </div>
        </div>

        {!contract.viewerIsAdmin && contract.status === "sent" && (
          <div className="mt-4 rounded-lg bg-[#fff8e6] px-4 py-3 text-[13px] text-[#7a5c00]">
            {contract.myAcceptedVersion === contract.version
              ? "Ya aceptaste esta versión. Falta la aceptación de la otra parte."
              : contract.otherAcceptedVersion === contract.version
                ? "La otra parte ya aceptó. Falta tu aceptación para que el contrato quede activo."
                : "Revisa el alcance, el monto y los hitos. Cuando ambas partes acepten, el contrato queda activo."}
          </div>
        )}

        {contract.conversationId && !contract.viewerIsAdmin && (
          <div className="mt-3">
            <Link href={`/dashboard/job/messages?c=${contract.conversationId}`} className="text-[13px] font-medium text-[#005bd3] hover:underline">Abrir conversación</Link>
          </div>
        )}
      </section>

      {editing ? (
        <form onSubmit={saveEdit} className={`${card} mt-4 space-y-4 p-5 sm:p-6`}>
          <h2 className="text-[15px] font-semibold text-[#303030]">Editar contrato (nueva versión)</h2>
          <div>
            <label className={label}>Título</label>
            <input className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={150} />
          </div>
          <div>
            <label className={label}>Alcance</label>
            <textarea className={input} rows={5} value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} maxLength={8000} />
          </div>
          <div>
            <label className={label}>Condiciones</label>
            <textarea className={input} rows={3} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} maxLength={8000} />
          </div>
          <div className="max-w-xs">
            <label className={label}>Monto total (USD)</label>
            <input type="number" min={1} className={input} value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} />
          </div>
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-[#303030]">Hitos</p>
                <p className="text-[12px] text-[#616161]">Total: {money(total)} · Hitos: {money(sum)}</p>
              </div>
              <button type="button" onClick={addMilestone} className="btn-secondary text-[12px]">+ Agregar hito</button>
            </div>
            <div className="mt-3 space-y-3">
              {milestones.map((m, i) => (
                <div key={i} className="rounded-lg border border-[#e3e3e3] p-3">
                  <div className="grid gap-2 sm:grid-cols-[1fr_140px_160px_auto]">
                    <input className={input} value={m.title} onChange={(e) => updateMilestone(i, { title: e.target.value })} placeholder={`Hito ${i + 1}: título`} maxLength={120} />
                    <input type="number" min={1} className={input} value={m.amount} onChange={(e) => updateMilestone(i, { amount: e.target.value })} placeholder="Monto" />
                    <input type="date" className={input} value={m.dueDate} onChange={(e) => updateMilestone(i, { dueDate: e.target.value })} />
                    <button type="button" onClick={() => removeMilestone(i)} disabled={milestones.length === 1} className="rounded-lg px-2 text-[12px] text-[#c70a24] hover:bg-[#fff1f0] disabled:opacity-40">Quitar</button>
                  </div>
                </div>
              ))}
            </div>
            {total > 0 && !sumOk && <p className="mt-2 text-[12px] text-[#8e0b21]">La suma de los hitos debe ser igual al monto total.</p>}
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy === "edit" || !sumOk} className="btn-primary text-sm disabled:opacity-60">{busy === "edit" ? "Guardando..." : "Guardar nueva versión"}</button>
            <button type="button" onClick={() => setEditing(false)} className="btn-secondary text-sm">Cancelar</button>
          </div>
        </form>
      ) : (
        <>
          <section className={`${card} mt-4 p-5 sm:p-6`}>
            <h2 className="text-[15px] font-semibold text-[#303030]">Alcance</h2>
            <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[#303030]">{contract.scope}</p>
            {contract.terms && (
              <>
                <h2 className="mt-5 text-[15px] font-semibold text-[#303030]">Condiciones</h2>
                <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[#303030]">{contract.terms}</p>
              </>
            )}
          </section>

          <section className={`${card} mt-4 p-5 sm:p-6`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#303030]">Hitos, pagos y entregas</h2>
                <p className="text-[13px] text-[#616161]">El dinero queda en garantía hasta que apruebes la entrega.</p>
              </div>
              <span className="text-[13px] font-semibold text-[#303030]">{money(contract.totalAmount, contract.currency)}</span>
            </div>

            <div className="mt-4 space-y-4">
              {contract.milestones.map((m: JobMilestone, i: number) => {
                const esc = ESCROW_STATUS[m.escrowStatus] || ESCROW_STATUS.unfunded;
                const deliveries: JobDelivery[] = m.deliveries || [];
                const latest = deliveries[0];
                const canPay = !contract.viewerIsAdmin && contract.myRole === "client" && ["active", "in_delivery"].includes(contract.status) && ["unfunded", "pending"].includes(m.escrowStatus);
                const canDeliver = !contract.viewerIsAdmin && contract.myRole === "freelancer" && m.escrowStatus === "funded" && ["active", "in_delivery"].includes(contract.status) && (!latest || !["submitted", "approved", "auto_approved"].includes(latest.status)) && !deliveries.some((d) => d.status === "submitted");
                const hasOpenDispute = contract.disputes.some((d) => d.status === "open" && (!d.milestoneId || d.milestoneId === m.id));
                return (
                  <div key={m.id || i} className="rounded-xl border border-[#e3e3e3] p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-semibold text-[#303030]">{i + 1}. {m.title}</p>
                          <span className={`badge ${esc.badge}`}>{esc.label}</span>
                          {m.escrowStatus === "funded" && <span className="badge">Garantía Klibix</span>}
                        </div>
                        <p className="mt-1 text-[12px] text-[#616161]">
                          Vence: {dateLabel(m.dueDate)} · Entrega: {m.status}
                          {m.releasedAt ? ` · Liberado ${dateLabel(m.releasedAt)}` : ""}
                        </p>
                        {m.escrowStatus === "released" && m.netAmount !== null && (
                          <p className="mt-1 text-[12px] text-[#0c5132]">
                            Neto al freelancer: {money(m.netAmount, contract.currency)} (comisión {money(m.platformFee || 0, contract.currency)})
                          </p>
                        )}
                        {hasOpenDispute && <p className="mt-1 text-[12px] text-[#8e0b21]">Hay una disputa abierta en este hito.</p>}
                      </div>
                      <p className="text-[15px] font-semibold text-[#303030]">{money(m.amount, contract.currency)}</p>
                    </div>

                    {canPay && m.id && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => fundMilestone(m.id!, "paypal")} disabled={busy === `pay:${m.id}:paypal`} className="btn-primary text-[12px] disabled:opacity-60">
                          {busy === `pay:${m.id}:paypal` ? "Abriendo..." : "Pagar con PayPal"}
                        </button>
                        <button type="button" onClick={() => fundMilestone(m.id!, "payphone")} disabled={busy === `pay:${m.id}:payphone`} className="btn-secondary text-[12px] disabled:opacity-60">
                          {busy === `pay:${m.id}:payphone` ? "Abriendo..." : "Pagar con Payphone"}
                        </button>
                      </div>
                    )}

                    {deliveries.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {deliveries.map((d) => {
                          const dst = DELIVERY_STATUS[d.status] || DELIVERY_STATUS.submitted;
                          return (
                            <div key={d.id} className="rounded-lg bg-[#f7f7f9] p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className={`badge ${dst.badge}`}>{dst.label}</span>
                                <span className="text-[11px] text-[#8a8a8a]">{dateTimeLabel(d.submittedAt)}</span>
                              </div>
                              {d.message && <p className="mt-2 whitespace-pre-line text-[13px] text-[#303030]">{d.message}</p>}
                              {d.attachments.length > 0 && (
                                <ul className="mt-2 flex flex-wrap gap-2">
                                  {d.attachments.map((a) => (
                                    <li key={a.id}>
                                      <button type="button" onClick={() => downloadAttachment(a.fileId, a.name)} className="btn-secondary text-[11px]">{a.name || "Adjunto"}</button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {d.status === "submitted" && d.autoApproveAt && (
                                <p className="mt-2 text-[11px] text-[#7a5c00]">Se aprueba automáticamente el {dateLabel(d.autoApproveAt)} si no hay cambios.</p>
                              )}
                              {d.clientNote && <p className="mt-2 text-[12px] text-[#8e0b21]">Cambios pedidos: {d.clientNote}</p>}
                              {!contract.viewerIsAdmin && contract.myRole === "client" && d.status === "submitted" && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                  <button type="button" onClick={() => approveDelivery(d.id)} disabled={approvingDelivery === d.id} className="btn-primary text-[12px] disabled:opacity-60">
                                    {approvingDelivery === d.id ? "Procesando..." : "Aprobar y liberar pago"}
                                  </button>
                                  <button type="button" onClick={() => setChangesFor(changesFor === d.id ? null : d.id)} className="btn-secondary text-[12px]">
                                    Pedir cambios
                                  </button>
                                </div>
                              )}
                              {changesFor === d.id && (
                                <div className="mt-2 space-y-2">
                                  <textarea className={input} rows={2} value={changesNote} onChange={(e) => setChangesNote(e.target.value)} maxLength={2000} placeholder="¿Qué debe cambiar?" />
                                  <button type="button" onClick={() => requestChanges(d.id)} disabled={approvingDelivery === d.id} className="btn-primary text-[12px] disabled:opacity-60">
                                    Enviar pedido de cambios
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {canDeliver && m.id && (
                      <>
                        {deliveryFor !== m.id ? (
                          <button type="button" onClick={() => setDeliveryFor(m.id!)} className="btn-primary mt-3 text-[12px]">Entregar este hito</button>
                        ) : (
                          <div className="mt-3 rounded-lg border border-[#e3e3e3] p-3">
                            <p className="text-[13px] font-semibold text-[#303030]">Nueva entrega</p>
                            <textarea className={`${input} mt-2`} rows={3} value={deliveryMessage} onChange={(e) => setDeliveryMessage(e.target.value)} maxLength={4000} placeholder="Explica qué entregas y cualquier indicación." />
                            <input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => setDeliveryFiles(Array.from(e.target.files || []).slice(0, 5))} className="mt-2 block w-full text-[12px] text-[#616161] file:mr-2 file:rounded-lg file:border-0 file:bg-[#f1f1f1] file:px-2.5 file:py-1.5 file:text-[12px] file:font-medium file:text-[#303030]" />
                            {deliveryFiles.length > 0 && <p className="mt-1 text-[11px] text-[#8a8a8a]">{deliveryFiles.map((f) => f.name).join(" · ")}</p>}
                            <div className="mt-2 flex gap-2">
                              <button type="button" onClick={() => submitDelivery(m.id!)} disabled={submittingDelivery} className="btn-primary text-[12px] disabled:opacity-60">{submittingDelivery ? "Enviando..." : "Enviar entrega"}</button>
                              <button type="button" onClick={() => setDeliveryFor(null)} className="btn-secondary text-[12px]">Cancelar</button>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className={`${card} mt-4 p-5 sm:p-6`}>
            <h2 className="text-[15px] font-semibold text-[#303030]">Aceptaciones</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[#e3e3e3] p-3">
                <p className="text-[12px] font-medium text-[#616161]">Tú</p>
                <p className="mt-1 text-[13px] text-[#303030]">{contract.myAcceptedAt ? `${dateTimeLabel(contract.myAcceptedAt)} · versión ${contract.myAcceptedVersion}` : "Pendiente"}</p>
              </div>
              <div className="rounded-lg border border-[#e3e3e3] p-3">
                <p className="text-[12px] font-medium text-[#616161]">{contract.other.displayName}</p>
                <p className="mt-1 text-[13px] text-[#303030]">{contract.otherAcceptedAt ? `${dateTimeLabel(contract.otherAcceptedAt)} · versión ${contract.otherAcceptedVersion}` : "Pendiente"}</p>
              </div>
            </div>
            {(contract.activatedAt || contract.cancelledAt) && (
              <p className="mt-3 text-[12px] text-[#616161]">
                {contract.activatedAt ? `Activo desde ${dateLabel(contract.activatedAt)}.` : ""}
                {contract.cancelledAt ? ` Cancelado ${dateLabel(contract.cancelledAt)}${contract.cancelReason ? `: ${contract.cancelReason}` : "."}` : ""}
              </p>
            )}
          </section>

          {contract.versions.length > 0 && (
            <section className={`${card} mt-4 p-5`}>
              <h2 className="text-[15px] font-semibold text-[#303030]">Versiones</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {contract.versions.map((v) => (
                  <li key={v.id} className="badge">Versión {v.version} · {dateLabel(v.createdAt)}</li>
                ))}
              </ul>
            </section>
          )}

          {contract.status === "completed" && (
            <section className={`${card} mt-4 p-5 sm:p-6`}>
              <h2 className="text-[15px] font-semibold text-[#303030]">Reseñas</h2>
              {contract.reviews.length === 0 ? (
                <p className="mt-1 text-[13px] text-[#8a8a8a]">Todavía no hay reseñas de este contrato.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {contract.reviews.map((r) => (
                    <li key={r.id} className="rounded-lg border border-[#e3e3e3] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[#303030]">{r.mine ? "Tu reseña" : r.from?.displayName || "La otra parte"}</span>
                        <Stars rating={r.rating} />
                      </div>
                      {r.comment && <p className="mt-1 whitespace-pre-line text-[13px] text-[#616161]">{r.comment}</p>}
                      <p className="mt-1 text-[11px] text-[#a0a0a0]">{dateLabel(r.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
              {!contract.reviews.some((r) => r.mine) && !contract.viewerIsAdmin && (
                <form onSubmit={submitReview} className="mt-4 rounded-lg bg-[#f7f7f9] p-3">
                  <p className="text-[13px] font-semibold text-[#303030]">Califica a {contract.other.displayName}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <select className={`${input} max-w-[110px]`} value={reviewRating} onChange={(e) => setReviewRating(e.target.value)}>
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} estrellas</option>)}
                    </select>
                    <span><Stars rating={Number(reviewRating)} /></span>
                  </div>
                  <textarea className={`${input} mt-2`} rows={2} value={reviewComment} onChange={(e) => setReviewComment(e.target.value)} maxLength={2000} placeholder="Cuenta cómo fue trabajar con esta persona (opcional)." />
                  <button type="submit" disabled={savingReview} className="btn-primary mt-2 text-sm disabled:opacity-60">{savingReview ? "Guardando..." : "Enviar reseña"}</button>
                </form>
              )}
            </section>
          )}

          {(contract.disputes.length > 0 || ["active", "in_delivery"].includes(contract.status)) && (
            <section className={`${card} mt-4 p-5 sm:p-6`}>
              <h2 className="text-[15px] font-semibold text-[#303030]">Disputas</h2>
              {contract.disputes.length === 0 ? (
                <p className="mt-1 text-[13px] text-[#8a8a8a]">No hay disputas. Si no llegan a un acuerdo, el equipo de Klibix puede revisar el caso.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {contract.disputes.map((d) => {
                    const st = DISPUTE_STATUS[d.status] || DISPUTE_STATUS.open;
                    return (
                      <li key={d.id} className="rounded-lg border border-[#e3e3e3] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-[13px] font-medium text-[#303030]">{d.reason}</p>
                          <span className={`badge ${st.badge}`}>{st.label}</span>
                        </div>
                        {d.details && <p className="mt-1 whitespace-pre-line text-[13px] text-[#616161]">{d.details}</p>}
                        {d.resolution && <p className="mt-1 text-[13px] text-[#303030]"><span className="font-medium">Decisión:</span> {d.resolution}</p>}
                        <p className="mt-1 text-[11px] text-[#a0a0a0]">Abierta {dateLabel(d.createdAt)}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
              {!contract.viewerIsAdmin && ["active", "in_delivery"].includes(contract.status) && contract.milestones.some((m) => ["funded", "disputed"].includes(m.escrowStatus)) && !contract.disputes.some((d) => d.status === "open") && (
                <div className="mt-4">
                  {!showDispute ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDisputeMilestone(contract.milestones.find((m) => ["funded", "disputed"].includes(m.escrowStatus))?.id || "");
                        setShowDispute(true);
                      }}
                      className="rounded-lg border border-[#d4d4d4] px-3 py-1.5 text-[13px] font-medium text-[#c70a24] hover:bg-[#fff1f0]"
                    >
                      Abrir una disputa
                    </button>
                  ) : (
                    <form onSubmit={openDispute} className="rounded-lg border border-[#e3e3e3] p-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <label className={label}>Motivo</label>
                          <input className={input} value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} maxLength={150} placeholder="Ej. La entrega no coincide con el alcance" />
                        </div>
                        <div>
                          <label className={label}>Hito en garantía</label>
                          <select className={input} value={disputeMilestone} onChange={(e) => setDisputeMilestone(e.target.value)} required>
                            <option value="">Elige un hito</option>
                            {contract.milestones.filter((m) => ["funded", "disputed"].includes(m.escrowStatus)).map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
                          </select>
                        </div>
                      </div>
                      <textarea className={`${input} mt-2`} rows={3} value={disputeDetails} onChange={(e) => setDisputeDetails(e.target.value)} maxLength={4000} placeholder="Explica lo que pasó con el mayor detalle posible." />
                      <div className="mt-2 flex gap-2">
                        <button type="submit" disabled={savingDispute} className="rounded-lg bg-[#c70a24] px-3 py-1.5 text-[13px] font-medium text-white hover:bg-[#a8081d] disabled:opacity-60">{savingDispute ? "Enviando..." : "Enviar disputa"}</button>
                        <button type="button" onClick={() => setShowDispute(false)} className="btn-secondary text-[13px]">Cancelar</button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </section>
          )}

          {!contract.viewerIsAdmin && !["completed", "cancelled"].includes(contract.status) && (
            <section className={`${card} mt-4 p-5`}>
              <h2 className="text-[15px] font-semibold text-[#303030]">Cancelar contrato</h2>
              <p className="text-[13px] text-[#616161]">Si no van a continuar, pueden cancelarlo y dejar el motivo registrado.</p>
              {!showCancel ? (
                <button type="button" onClick={() => setShowCancel(true)} className="mt-3 rounded-lg border border-[#d4d4d4] px-3 py-1.5 text-[13px] font-medium text-[#c70a24] hover:bg-[#fff1f0]">Cancelar contrato</button>
              ) : (
                <div className="mt-3 space-y-2">
                  <textarea className={input} rows={3} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} maxLength={1000} placeholder="Motivo (opcional)" />
                  <div className="flex gap-2">
                    <button type="button" onClick={cancelContract} disabled={busy === "cancel"} className="rounded-lg bg-[#c70a24] px-3 py-1.5 text-[13px] font-medium text-white hover:bg-[#a8081d] disabled:opacity-60">{busy === "cancel" ? "Cancelando..." : "Confirmar cancelación"}</button>
                    <button type="button" onClick={() => setShowCancel(false)} className="btn-secondary text-[13px]">Volver</button>
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}
