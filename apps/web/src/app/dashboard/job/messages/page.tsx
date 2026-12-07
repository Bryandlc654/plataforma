"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import {
  CONTRACT_STATUS,
  JobChatMessage,
  JobConversation,
  JobConversationDetail,
  OFFER_STATUS,
  dateTimeLabel,
  money,
  timeAgo,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";
const input = "input-field";

const errorMessage = (e: any, fallback: string) => e?.response?.data?.message || e?.message || fallback;

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "K";
}

function Avatar({ name, url, size = "h-9 w-9" }: { name: string; url?: string | null; size?: string }) {
  return url ? (
    <img src={url} alt="" className={`${size} flex-shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${size} flex flex-shrink-0 items-center justify-center rounded-full bg-[#201b51] text-[12px] font-bold text-white`}>{initials(name)}</span>
  );
}

async function uploadMessageFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res: any = await api.post("/job/files?purpose=message", fd);
  return unwrap<{ id: string }>(res).id;
}

export default function JobMessagesPage() {
  const { user } = useAuthStore();
  const isPlatformStaff = !!user?.roles?.some((r) => ["super_admin", "platform_admin", "support"].includes(r));
  const [conversations, setConversations] = useState<JobConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [detail, setDetail] = useState<JobConversationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [showOffer, setShowOffer] = useState(false);
  const [offer, setOffer] = useState({ amount: "", deliveryDays: "", note: "" });
  const [offering, setOffering] = useState(false);
  const [responding, setResponding] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadList = useCallback(async () => {
    const res: any = await api.get("/job/conversations");
    return unwrap<JobConversation[]>(res) || [];
  }, []);

  const loadDetail = useCallback(async (id: string, silent = false) => {
    if (!silent) setDetailLoading(true);
    try {
      setDetail(unwrap<JobConversationDetail>(await api.get(`/job/conversations/${id}`)));
      setError(null);
    } catch (e: any) {
      setError(errorMessage(e, "No pudimos cargar la conversación."));
    } finally {
      if (!silent) setDetailLoading(false);
    }
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
    if (typeof window !== "undefined") window.history.replaceState(null, "", `/dashboard/job/messages?c=${encodeURIComponent(id)}`);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const items = await loadList();
        setConversations(items);
        const fromUrl = new URLSearchParams(window.location.search).get("c");
        const first = fromUrl || items[0]?.id || null;
        if (first) selectConversation(first);
      } catch (e: any) {
        setError(errorMessage(e, "No pudimos cargar tus conversaciones."));
      } finally {
        setLoading(false);
      }
    })();
  }, [loadList, selectConversation]);

  useEffect(() => {
    if (!activeId) {
      setDetail(null);
      return;
    }
    loadDetail(activeId);
  }, [activeId, loadDetail]);

  // Refresco periódico: avisos de mensajes nuevos y ofertas.
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const items = await loadList();
        setConversations(items);
        if (activeId) await loadDetail(activeId, true);
      } catch {}
    }, 12_000);
    return () => clearInterval(timer);
  }, [activeId, loadList, loadDetail]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [detail?.messages.length]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(null), 5000);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId) return;
    if (!body.trim() && files.length === 0) return;
    setSending(true);
    setError(null);
    try {
      const attachmentIds = await Promise.all(files.slice(0, 5).map(uploadMessageFile));
      await api.post(`/job/conversations/${activeId}/messages`, { body, attachmentIds });
      setBody("");
      setFiles([]);
      await loadDetail(activeId);
      const items = await loadList();
      setConversations(items);
    } catch (err: any) {
      setError(errorMessage(err, "No pudimos enviar el mensaje."));
    } finally {
      setSending(false);
    }
  };

  const sendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeId) return;
    const amount = Number(offer.amount);
    const deliveryDays = Number(offer.deliveryDays);
    if (!Number.isFinite(amount) || amount < 1) return setError("Escribe un precio válido.");
    if (!Number.isFinite(deliveryDays) || deliveryDays < 1) return setError("Escribe un plazo válido.");
    setOffering(true);
    setError(null);
    try {
      await api.post(`/job/conversations/${activeId}/offers`, { amount, deliveryDays, note: offer.note });
      setOffer({ amount: "", deliveryDays: "", note: "" });
      setShowOffer(false);
      flash("Oferta enviada.");
      await loadDetail(activeId);
      const items = await loadList();
      setConversations(items);
    } catch (err: any) {
      setError(errorMessage(err, "No pudimos enviar la oferta."));
    } finally {
      setOffering(false);
    }
  };

  const respond = async (offerId: string, action: "accept" | "decline") => {
    if (!activeId) return;
    setResponding(offerId);
    setError(null);
    try {
      await api.post(`/job/offers/${offerId}/respond`, { action });
      flash(action === "accept" ? "Oferta aceptada." : "Oferta rechazada.");
      await loadDetail(activeId);
    } catch (err: any) {
      setError(errorMessage(err, "No pudimos responder la oferta."));
    } finally {
      setResponding(null);
    }
  };

  const download = async (fileId: string, name: string | null) => {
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

  const renderMessage = (m: JobChatMessage) => {
    if (m.kind === "system") {
      return (
        <div key={m.id} className="my-1 flex justify-center">
          <span className="rounded-full bg-[#e9e9e9] px-3 py-1 text-center text-[11px] text-[#616161]">{m.body}</span>
        </div>
      );
    }
    if (m.kind === "offer" && m.offer) {
      const o = m.offer;
      const st = OFFER_STATUS[o.status] || OFFER_STATUS.pending;
      return (
        <div key={m.id} className={`my-2 flex ${m.mine ? "justify-end" : "justify-start"}`}>
          <div className={`w-full max-w-[420px] rounded-xl border p-4 ${m.mine ? "border-[#d8ccf4] bg-[#f6f2ff]" : "border-[#e3e3e3] bg-white"}`}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-semibold text-[#303030]">{m.mine ? "Tu oferta" : "Oferta recibida"}</p>
              <span className={`badge ${st.badge}`}>{st.label}</span>
            </div>
            <p className="mt-1 text-[18px] font-bold text-[#303030]">{money(o.amount, o.currency)}</p>
            <p className="text-[12px] text-[#616161]">Entrega en {o.deliveryDays} días</p>
            {o.note && <p className="mt-2 whitespace-pre-line text-[13px] text-[#303030]">{o.note}</p>}
            {o.status === "pending" && !m.mine && !isPlatformStaff && (
              <div className="mt-3 flex gap-2">
                <button type="button" disabled={responding === o.id} onClick={() => respond(o.id, "accept")} className="btn-primary flex-1 text-[12px] disabled:opacity-60">Aceptar</button>
                <button type="button" disabled={responding === o.id} onClick={() => respond(o.id, "decline")} className="rounded-lg border border-[#d4d4d4] px-3 py-1.5 text-[12px] font-medium text-[#c70a24] hover:bg-[#fff1f0] disabled:opacity-60">Rechazar</button>
              </div>
            )}
            {o.status === "pending" && m.mine && (
              <p className="mt-2 text-[12px] text-[#8a8a8a]">Esperando respuesta. Puedes enviar una contraoferta abajo.</p>
            )}
          </div>
        </div>
      );
    }
    return (
      <div key={m.id} className={`my-1.5 flex ${m.mine ? "justify-end" : "justify-start"}`}>
        <div className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 ${m.mine ? "bg-[#201b51] text-white" : "bg-white text-[#303030] shadow-[0_0_0_1px_rgba(0,0,0,0.06)]"}`}>
          {!m.mine && <p className="mb-0.5 text-[11px] font-semibold opacity-70">{m.sender.displayName}</p>}
          {m.body && <p className="whitespace-pre-line text-[13px] leading-relaxed">{m.body}</p>}
          {m.attachments.length > 0 && (
            <ul className="mt-2 space-y-1">
              {m.attachments.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => download(a.fileId, a.name)} className={`text-[12px] underline ${m.mine ? "text-white/85" : "text-[#005bd3]"}`}>
                    {a.name || "Adjunto"}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className={`mt-1 text-right text-[10px] ${m.mine ? "text-white/50" : "text-[#8a8a8a]"}`}>{dateTimeLabel(m.createdAt)}</p>
        </div>
      </div>
    );
  };

  const active = conversations.find((c) => c.id === activeId);
  const other = detail?.conversation.other || active?.other;
  const project = detail?.conversation.project || active?.project;

  return (
    <main className="mx-auto w-full max-w-[1250px] p-3 sm:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Mensajes</h1>
          <p className="page-subtitle">Habla con la otra parte, negocia y deja el acuerdo dentro de Klibix Job.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/job/projects" className="btn-secondary text-sm">Proyectos</Link>
          <Link href="/dashboard/job/contracts" className="btn-secondary text-sm">Contratos</Link>
        </div>
      </div>

      {error && <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</div>}
      {notice && <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-800">{notice}</div>}

      {loading ? (
        <div className={`${card} h-96 animate-pulse`} />
      ) : conversations.length === 0 ? (
        <section className={`${card} p-10 text-center`}>
          <p className="text-[14px] font-medium text-[#303030]">Todavía no tienes conversaciones</p>
          <p className="mt-1 text-[13px] text-[#8a8a8a]">Abre una desde un proyecto o desde el perfil de un freelancer.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/dashboard/job/projects" className="btn-primary">Ver proyectos</Link>
            <a href="/job/freelancers" target="_blank" rel="noreferrer" className="btn-secondary">Directorio de freelancers</a>
          </div>
        </section>
      ) : (
        <div className={`${card} grid overflow-hidden lg:grid-cols-[320px_1fr]`} style={{ minHeight: "68vh" }}>
          {/* Lista de conversaciones */}
          <aside className={`border-r border-[#ebebeb] ${activeId ? "hidden lg:block" : "block"}`}>
            <div className="border-b border-[#ebebeb] px-4 py-3">
              <p className="text-[13px] font-semibold text-[#303030]">Conversaciones</p>
              <p className="text-[12px] text-[#8a8a8a]">{conversations.length}</p>
            </div>
            <ul className="max-h-[62vh] divide-y divide-[#f1f1f1] overflow-y-auto">
              {conversations.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => selectConversation(c.id)}
                    className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition ${c.id === activeId ? "bg-[#f4f1ff]" : "hover:bg-[#f7f7f7]"}`}
                  >
                    <Avatar name={c.other.displayName} url={c.other.avatarUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-semibold text-[#303030]">{c.other.displayName}</span>
                        {c.unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c70a24] px-1 text-[10px] font-bold text-white">{c.unread}</span>}
                      </span>
                      {c.project && <span className="block truncate text-[11px] text-[#8a8a8a]">{c.project.title}</span>}
                      <span className="mt-0.5 block truncate text-[12px] text-[#616161]">
                        {c.lastMessage ? `${c.lastMessage.mine ? "Tú: " : ""}${c.lastMessage.offer ? "Oferta" : c.lastMessage.body}` : "Sin mensajes"}
                      </span>
                      <span className="text-[10px] text-[#a0a0a0]">{timeAgo(c.lastMessageAt || c.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          {/* Chat */}
          <section className={`flex min-h-[62vh] flex-col ${activeId ? "flex" : "hidden lg:flex"}`}>
            {other ? (
              <>
                <div className="flex items-center gap-3 border-b border-[#ebebeb] px-4 py-3">
                  <button type="button" onClick={() => setActiveId(null)} className="rounded-lg px-1.5 py-1 text-[18px] text-[#616161] hover:bg-[#f1f1f1] lg:hidden" aria-label="Volver">←</button>
                  <Avatar name={other.displayName} url={other.avatarUrl} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-[#303030]">{other.displayName}</p>
                    <p className="truncate text-[12px] text-[#616161]">
                      {project ? project.title : "Conversación directa"}
                      {other.identityVerified ? " · Identidad verificada" : ""}
                    </p>
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-2">
                    {project && <Link href={`/dashboard/job/projects/${project.id}`} className="hidden text-[12px] font-medium text-[#005bd3] hover:underline sm:block">Ver proyecto</Link>}
                    {!isPlatformStaff && <Link href={`/dashboard/job/contracts/new?c=${activeId}`} className="btn-primary text-[12px]">Crear contrato</Link>}
                  </div>
                </div>

                {detail && detail.contracts.length > 0 && (
                  <div className="flex flex-wrap gap-2 border-b border-[#ebebeb] bg-[#fafafa] px-4 py-2">
                    {detail.contracts.map((c) => {
                      const st = CONTRACT_STATUS[c.status] || CONTRACT_STATUS.draft;
                      return (
                        <Link key={c.id} href={`/dashboard/job/contracts/${c.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3e3e3] bg-white px-2 py-1 text-[11px] text-[#303030] hover:bg-[#f7f7f7]">
                          Contrato v{c.version} <span className={`badge ${st.badge}`}>{st.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}

                <div className="min-h-0 flex-1 overflow-y-auto bg-[#f7f7f9] px-3 py-4 sm:px-5">
                  {detailLoading && !detail ? (
                    <div className="py-10 text-center text-[13px] text-[#616161]">Cargando mensajes...</div>
                  ) : detail && detail.messages.length > 0 ? (
                    detail.messages.map(renderMessage)
                  ) : (
                    <div className="py-10 text-center">
                      <p className="text-[13px] font-medium text-[#303030]">Empieza la conversación</p>
                      <p className="mt-1 text-[12px] text-[#8a8a8a]">Preséntate, cuenta qué necesitas y negocia precio y plazo.</p>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>

                {detail && !detail.hasActiveContract && (
                  <p className="border-t border-[#ebebeb] bg-[#fff8e6] px-4 py-2 text-[11px] text-[#7a5c00]">
                    Antes de que el contrato esté activo no puedes compartir teléfonos, correos, enlaces ni usuarios de redes sociales.
                  </p>
                )}

                {isPlatformStaff && (
                  <p className="border-t border-[#ebebeb] bg-[#eef4ff] px-4 py-2 text-[11px] text-[#1d4c8a]">
                    Vista de administración (solo lectura). Puedes revisar la conversación y los archivos como evidencia de una disputa.
                  </p>
                )}

                {showOffer && !isPlatformStaff && (
                  <form onSubmit={sendOffer} className="border-t border-[#ebebeb] bg-white px-4 py-3">
                    <p className="text-[13px] font-semibold text-[#303030]">Oferta o contraoferta</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <input type="number" min={1} className={input} value={offer.amount} onChange={(e) => setOffer({ ...offer, amount: e.target.value })} placeholder="Precio total (USD)" />
                      <input type="number" min={1} max={730} className={input} value={offer.deliveryDays} onChange={(e) => setOffer({ ...offer, deliveryDays: e.target.value })} placeholder="Plazo en días" />
                    </div>
                    <textarea className={`${input} mt-2`} rows={2} value={offer.note} onChange={(e) => setOffer({ ...offer, note: e.target.value })} maxLength={1000} placeholder="Nota de la oferta (opcional)" />
                    <div className="mt-2 flex gap-2">
                      <button type="submit" disabled={offering} className="btn-primary text-sm disabled:opacity-60">{offering ? "Enviando..." : "Enviar oferta"}</button>
                      <button type="button" onClick={() => setShowOffer(false)} className="btn-secondary text-sm">Cancelar</button>
                    </div>
                  </form>
                )}

                {!isPlatformStaff && (
                <form onSubmit={send} className="border-t border-[#ebebeb] bg-white px-3 py-3 sm:px-4">
                  <div className="flex items-end gap-2">
                    <textarea
                      className="input-field min-h-[44px] max-h-32 flex-1 resize-y"
                      rows={2}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder="Escribe un mensaje..."
                      maxLength={5000}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          send(e as any);
                        }
                      }}
                    />
                    <button type="submit" disabled={sending || (!body.trim() && files.length === 0)} className="btn-primary h-11 px-4 text-sm disabled:opacity-60">
                      {sending ? "..." : "Enviar"}
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
                      className="text-[12px] text-[#616161] file:mr-2 file:rounded-lg file:border-0 file:bg-[#f1f1f1] file:px-2.5 file:py-1.5 file:text-[12px] file:font-medium file:text-[#303030]"
                    />
                    {files.length > 0 && <span className="text-[11px] text-[#8a8a8a]">{files.length} archivo(s)</span>}
                    <button type="button" onClick={() => setShowOffer((v) => !v)} className="ml-auto text-[12px] font-medium text-[#005bd3] hover:underline">
                      {showOffer ? "Ocultar oferta" : "Enviar oferta"}
                    </button>
                  </div>
                </form>
                )}
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-center text-[13px] text-[#8a8a8a]">
                Elige una conversación para empezar.
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
