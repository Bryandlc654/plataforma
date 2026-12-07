"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { JobConversationDetail, money, unwrap } from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";
const label = "mb-1 block text-[13px] font-medium text-[#303030]";
const input = "input-field";

interface MilestoneRow {
  title: string;
  amount: string;
  dueDate: string;
}

const emptyMilestone: MilestoneRow = { title: "", amount: "", dueDate: "" };

const errorMessage = (e: any, fallback: string) => e?.response?.data?.message || e?.message || fallback;

export default function JobNewContractPage() {
  const router = useRouter();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversation, setConversation] = useState<JobConversationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", scope: "", terms: "", totalAmount: "" });
  const [milestones, setMilestones] = useState<MilestoneRow[]>([{ ...emptyMilestone }]);

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    setConversationId(c);
    if (!c) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const data = unwrap<JobConversationDetail>(await api.get(`/job/conversations/${c}`));
        setConversation(data);
        setForm((f) => ({ ...f, title: data.conversation.project?.title ? `Contrato: ${data.conversation.project.title}` : f.title }));
      } catch (e: any) {
        setError(errorMessage(e, "No pudimos cargar la conversación."));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const total = Number(form.totalAmount) || 0;
  const sum = milestones.reduce((acc, m) => acc + (Number(m.amount) || 0), 0);
  const sumOk = total > 0 && Math.abs(sum - total) <= 0.01;

  const addMilestone = () => setMilestones((m) => [...m, { ...emptyMilestone }]);
  const removeMilestone = (i: number) => setMilestones((m) => m.filter((_, idx) => idx !== i));
  const updateMilestone = (i: number, patch: Partial<MilestoneRow>) =>
    setMilestones((m) => m.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversationId) return;
    if (form.title.trim().length < 5) return setError("Escribe un título de al menos 5 caracteres.");
    if (form.scope.trim().length < 30) return setError("Describe el alcance en al menos 30 caracteres.");
    if (total < 1) return setError("Escribe el monto total del contrato.");
    if (milestones.length === 0) return setError("Agrega al menos un hito.");
    if (!sumOk) return setError("La suma de los hitos debe ser igual al monto total.");
    setSaving(true);
    setError(null);
    try {
      const res: any = await api.post("/job/contracts", {
        conversationId,
        title: form.title,
        scope: form.scope,
        terms: form.terms,
        totalAmount: total,
        milestones: milestones.map((m) => ({ title: m.title, amount: Number(m.amount), dueDate: m.dueDate || undefined })),
      });
      const data = unwrap<{ id: string }>(res);
      router.push(`/dashboard/job/contracts/${data.id}`);
    } catch (err: any) {
      setError(errorMessage(err, "No pudimos crear el contrato."));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6"><div className={`${card} h-64 animate-pulse`} /></main>;
  }

  if (!conversationId || !conversation) {
    return (
      <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
        <section className={`${card} p-6`}>
          <h1 className="page-title">Crear contrato</h1>
          <p className="page-subtitle">El contrato se crea desde una conversación con la otra parte.</p>
          {error && <p className="mt-2 text-[13px] text-[#8e0b21]">{error}</p>}
          <Link href="/dashboard/job/messages" className="btn-primary mt-4 inline-flex">Ir a mensajes</Link>
        </section>
      </main>
    );
  }

  const other = conversation.conversation.other;

  return (
    <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
      <div className="mb-4">
        <Link href={`/dashboard/job/messages?c=${conversationId}`} className="text-[13px] font-medium text-[#005bd3] hover:underline">← Volver a la conversación</Link>
      </div>
      <div className="mb-5">
        <h1 className="page-title">Nuevo contrato</h1>
        <p className="page-subtitle">
          Con {other.displayName}{conversation.conversation.project ? ` · ${conversation.conversation.project.title}` : ""}. Después de crearlo podrás enviarlo para que lo acepten.
        </p>
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>}

      <form onSubmit={submit} className={`${card} p-5 sm:p-6 space-y-4`}>
        <div>
          <label className={label}>Título del contrato</label>
          <input className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={150} />
        </div>
        <div>
          <label className={label}>Alcance</label>
          <textarea className={input} rows={5} value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })} maxLength={8000} placeholder="Qué incluye el trabajo, entregables y límites." />
        </div>
        <div>
          <label className={label}>Condiciones (opcional)</label>
          <textarea className={input} rows={3} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} maxLength={8000} placeholder="Forma de trabajo, revisiones, propiedad del resultado, etc." />
        </div>
        <div className="max-w-xs">
          <label className={label}>Monto total (USD)</label>
          <input type="number" min={1} className={input} value={form.totalAmount} onChange={(e) => setForm({ ...form, totalAmount: e.target.value })} placeholder="Ej. 500" />
        </div>

        <div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-[#303030]">Hitos</p>
              <p className="text-[12px] text-[#616161]">La suma debe ser igual al monto total. Total: {money(total)} · Hitos: {money(sum)}</p>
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
          <button type="submit" disabled={saving || !sumOk} className="btn-primary text-sm disabled:opacity-60">{saving ? "Creando..." : "Crear contrato"}</button>
          <Link href={`/dashboard/job/messages?c=${conversationId}`} className="btn-secondary text-sm">Cancelar</Link>
        </div>
      </form>
    </main>
  );
}
