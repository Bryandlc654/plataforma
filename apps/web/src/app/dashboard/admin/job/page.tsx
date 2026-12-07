"use client";

import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";
import {
  CREDENTIAL_TYPES,
  DOCUMENT_TYPES,
  STATUS_META,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";
const label = "mb-1 block text-[13px] font-medium text-[#303030]";

type Tab = "identity" | "credentials";
type StatusFilter = "pending" | "verified" | "rejected";

interface Summary {
  identityPending: number;
  credentialsPending: number;
  freelancers: number;
  clients: number;
  verified: number;
}

interface IdentityRow {
  id: string;
  status: Exclude<StatusFilter, never>;
  documentType: string;
  documentNumber: string;
  country: string;
  fullName: string;
  birthDate: string | null;
  frontFileId: string;
  backFileId: string | null;
  selfieFileId: string;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  profile: { id: string; role: string; displayName: string; email: string };
}

interface CredentialRow {
  id: string;
  status: StatusFilter;
  type: string;
  title: string;
  issuer: string;
  issuedAt: string | null;
  expiresAt: string | null;
  credentialId: string | null;
  credentialUrl: string | null;
  fileId: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  profile: { id: string; displayName: string; category: string | null; email: string };
}

type Row = IdentityRow | CredentialRow;

const fmtDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString("es", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const isIdentity = (row: Row): row is IdentityRow => "documentType" in row;

export default function AdminJobPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [tab, setTab] = useState<Tab>("identity");
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<Row | null>(null);
  const [decision, setDecision] = useState<"verified" | "rejected">("verified");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);

  const [preview, setPreview] = useState<{ url: string; kind: "image" | "pdf" | "other"; name: string } | null>(null);
  const [previewLoading, setPreviewLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, list]: any[] = await Promise.all([
        api.get("/job/admin/summary"),
        api.get(`/job/admin/${tab}?status=${status}`),
      ]);
      setSummary(unwrap<Summary>(s));
      setRows(unwrap<Row[]>(list) || []);
      setError(null);
    } catch (e: any) {
      setError(e?.response?.data?.message || "No pudimos cargar la cola de revisión.");
    } finally {
      setLoading(false);
    }
  }, [tab, status]);

  useEffect(() => { load(); }, [load]);

  // Cierra la vista previa y libera el objeto binario.
  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview.url); };
  }, [preview]);

  const openPreview = async (fileId: string, name: string) => {
    setPreviewLoading(fileId);
    try {
      const res: any = await api.get(`/job/files/${encodeURIComponent(fileId)}`, { responseType: "blob" });
      const blob: Blob = res instanceof Blob ? res : new Blob([res]);
      const kind = blob.type === "application/pdf" ? "pdf" : blob.type.startsWith("image/") ? "image" : "other";
      setPreview({ url: URL.createObjectURL(blob), kind, name });
    } catch (e: any) {
      setRowError(e?.response?.data?.message || "No pudimos abrir el archivo.");
    } finally {
      setPreviewLoading(null);
    }
  };

  const closePreview = () => {
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview(null);
  };

  const openReview = (row: Row, next: "verified" | "rejected") => {
    setSelected(row);
    setDecision(next);
    setNote(row.reviewNote || "");
    setRowError(null);
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (decision === "rejected" && !note.trim()) {
      setRowError("Escribe el motivo del rechazo: la persona lo verá para corregirlo.");
      return;
    }
    setSaving(true);
    setRowError(null);
    try {
      const kind = isIdentity(selected) ? "identity" : "credentials";
      await api.post(`/job/admin/${kind}/${selected.id}/review`, { decision, note: note.trim() || undefined });
      setSelected(null);
      await load();
    } catch (err: any) {
      setRowError(err?.response?.data?.message || "No pudimos guardar la revisión.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1150px] p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="page-title">Klibix Job</h1>
        <p className="page-subtitle">Revisa identidades y certificaciones antes de mostrar las insignias.</p>
      </div>

      {error && <div className={`${card} mb-4 p-4 text-[13px] text-[#8e0b21]`}>{error}</div>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className={`${card} p-4`}>
          <p className="text-[13px] font-medium text-[#616161]">Identidades por revisar</p>
          <p className="mt-1 text-2xl font-bold text-[#303030]">{summary?.identityPending ?? "—"}</p>
        </div>
        <div className={`${card} p-4`}>
          <p className="text-[13px] font-medium text-[#616161]">Certificaciones por revisar</p>
          <p className="mt-1 text-2xl font-bold text-[#303030]">{summary?.credentialsPending ?? "—"}</p>
        </div>
        <div className={`${card} p-4`}>
          <p className="text-[13px] font-medium text-[#616161]">Freelancers</p>
          <p className="mt-1 text-2xl font-bold text-[#303030]">{summary?.freelancers ?? "—"}</p>
        </div>
        <div className={`${card} p-4`}>
          <p className="text-[13px] font-medium text-[#616161]">Clientes</p>
          <p className="mt-1 text-2xl font-bold text-[#303030]">{summary?.clients ?? "—"}</p>
        </div>
        <div className={`${card} p-4`}>
          <p className="text-[13px] font-medium text-[#616161]">Identidades verificadas</p>
          <p className="mt-1 text-2xl font-bold text-[#303030]">{summary?.verified ?? "—"}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-lg bg-[#e3e3e3] p-1">
          <button
            onClick={() => setTab("identity")}
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${tab === "identity" ? "bg-white text-[#303030] shadow-sm" : "text-[#616161] hover:text-[#303030]"}`}
          >
            Identidades {summary?.identityPending ? `(${summary.identityPending})` : ""}
          </button>
          <button
            onClick={() => setTab("credentials")}
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium ${tab === "credentials" ? "bg-white text-[#303030] shadow-sm" : "text-[#616161] hover:text-[#303030]"}`}
          >
            Certificaciones {summary?.credentialsPending ? `(${summary.credentialsPending})` : ""}
          </button>
        </div>
        <select className="input-field w-full sm:w-48" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
          <option value="pending">Pendientes</option>
          <option value="verified">Aprobadas</option>
          <option value="rejected">Rechazadas</option>
        </select>
      </div>

      <section className={`${card} mt-4 overflow-hidden`}>
        {loading ? (
          <div className="p-8 text-center text-[13px] text-[#616161]">Cargando revisión...</div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-[13px] font-medium text-[#303030]">No hay {tab === "identity" ? "identidades" : "certificaciones"} en este estado.</p>
            <p className="mt-1 text-[13px] text-[#8a8a8a]">Cuando alguien envíe una, aparecerá aquí.</p>
          </div>
        ) : tab === "identity" ? (
          <ul className="divide-y divide-[#ebebeb]">
            {(rows as IdentityRow[]).map((row) => {
              const st = STATUS_META[row.status] || STATUS_META.pending;
              return (
                <li key={row.id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[14px] font-semibold text-[#303030]">{row.profile.displayName}</p>
                        <span className="badge badge-info">{row.profile.role === "freelancer" ? "Freelancer" : "Cliente"}</span>
                        <span className={`badge ${st.badge}`}>{st.label}</span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#616161]">{row.profile.email} · enviado el {fmtDate(row.createdAt)}</p>
                      <div className="mt-3 grid gap-x-6 gap-y-1 text-[13px] text-[#303030] sm:grid-cols-2">
                        <p><span className="font-medium">Documento:</span> {DOCUMENT_TYPES[row.documentType] || row.documentType}</p>
                        <p><span className="font-medium">Número:</span> {row.documentNumber}</p>
                        <p><span className="font-medium">Nombre:</span> {row.fullName}</p>
                        <p><span className="font-medium">País:</span> {row.country}</p>
                        <p><span className="font-medium">Nacimiento:</span> {fmtDate(row.birthDate)}</p>
                      </div>
                      {row.status === "rejected" && row.reviewNote && <p className="mt-2 text-[12px] text-[#8e0b21]">Motivo: {row.reviewNote}</p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => openPreview(row.frontFileId, "Frente del documento")} className="btn-secondary text-[12px]" disabled={previewLoading === row.frontFileId}>
                          {previewLoading === row.frontFileId ? "Abriendo..." : "Ver frente"}
                        </button>
                        {row.backFileId && (
                          <button type="button" onClick={() => openPreview(row.backFileId!, "Reverso del documento")} className="btn-secondary text-[12px]" disabled={previewLoading === row.backFileId}>
                            {previewLoading === row.backFileId ? "Abriendo..." : "Ver reverso"}
                          </button>
                        )}
                        <button type="button" onClick={() => openPreview(row.selfieFileId, "Selfie con el documento")} className="btn-secondary text-[12px]" disabled={previewLoading === row.selfieFileId}>
                          {previewLoading === row.selfieFileId ? "Abriendo..." : "Ver selfie"}
                        </button>
                      </div>
                    </div>
                    {row.status === "pending" && (
                      <div className="flex flex-shrink-0 gap-2">
                        <button type="button" onClick={() => openReview(row, "rejected")} className="rounded-lg border border-[#d4d4d4] px-3 py-1.5 text-[13px] font-medium text-[#c70a24] hover:bg-[#fff1f0]">Rechazar</button>
                        <button type="button" onClick={() => openReview(row, "verified")} className="btn-primary text-[13px]">Aprobar</button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="divide-y divide-[#ebebeb]">
            {(rows as CredentialRow[]).map((row) => {
              const st = STATUS_META[row.status] || STATUS_META.pending;
              return (
                <li key={row.id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[14px] font-semibold text-[#303030]">{row.title}</p>
                        <span className={`badge ${st.badge}`}>{st.label}</span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#616161]">
                        {row.issuer} · {CREDENTIAL_TYPES[row.type] || row.type} · {row.profile.displayName} ({row.profile.email})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[#303030]">
                        <p><span className="font-medium">Emitida:</span> {fmtDate(row.issuedAt)}</p>
                        <p><span className="font-medium">Vence:</span> {fmtDate(row.expiresAt)}</p>
                        {row.credentialId && <p><span className="font-medium">ID:</span> {row.credentialId}</p>}
                      </div>
                      {row.status === "rejected" && row.reviewNote && <p className="mt-2 text-[12px] text-[#8e0b21]">Motivo: {row.reviewNote}</p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {row.fileId && (
                          <button type="button" onClick={() => openPreview(row.fileId!, row.title)} className="btn-secondary text-[12px]" disabled={previewLoading === row.fileId}>
                            {previewLoading === row.fileId ? "Abriendo..." : "Ver archivo"}
                          </button>
                        )}
                        {row.credentialUrl && (
                          <a href={row.credentialUrl} target="_blank" rel="noreferrer" className="btn-secondary text-[12px]">Abrir enlace</a>
                        )}
                      </div>
                    </div>
                    {row.status === "pending" && (
                      <div className="flex flex-shrink-0 gap-2">
                        <button type="button" onClick={() => openReview(row, "rejected")} className="rounded-lg border border-[#d4d4d4] px-3 py-1.5 text-[13px] font-medium text-[#c70a24] hover:bg-[#fff1f0]">Rechazar</button>
                        <button type="button" onClick={() => openReview(row, "verified")} className="btn-primary text-[13px]">Aprobar</button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Revisión */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => !saving && setSelected(null)} />
          <form onSubmit={submitReview} className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-[#303030]">
              {decision === "verified" ? "Aprobar" : "Rechazar"} {isIdentity(selected) ? "identidad" : "certificación"}
            </h3>
            <p className="mt-1 text-[13px] text-[#616161]">
              {isIdentity(selected) ? selected.profile.displayName : selected.title}
            </p>
            <div className="mt-4">
              <label className={label} htmlFor="review-note">{decision === "rejected" ? "Motivo del rechazo (obligatorio)" : "Nota para la persona (opcional)"}</label>
              <textarea id="review-note" className="input-field" rows={4} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
                placeholder={decision === "rejected" ? "Ej. La foto del documento está borrosa. Vuelve a subirla." : "Ej. Revisado correctamente."} />
            </div>
            {rowError && <p className="mt-2 text-[13px] text-[#8e0b21]">{rowError}</p>}
            <p className="mt-2 text-[12px] text-[#8a8a8a]">La persona recibirá un correo con el resultado.</p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => setSelected(null)} disabled={saving} className="btn-secondary flex-1 text-sm">Cancelar</button>
              <button type="submit" disabled={saving} className="btn-primary flex-1 text-sm disabled:opacity-60">
                {saving ? "Guardando..." : decision === "verified" ? "Aprobar" : "Rechazar"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Vista previa de archivos privados */}
      {preview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onClick={closePreview}>
          <div className="flex max-h-[92vh] w-full max-w-[900px] flex-col overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#ebebeb] px-4 py-3">
              <p className="truncate text-[14px] font-semibold text-[#303030]">{preview.name}</p>
              <button type="button" onClick={closePreview} className="rounded-lg px-2 py-1 text-[13px] text-[#616161] hover:bg-[#f1f1f1]">Cerrar</button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-[#f7f7f7] p-3">
              {preview.kind === "image" ? (
                <img src={preview.url} alt={preview.name} className="mx-auto max-h-[75vh] w-auto rounded-lg bg-white object-contain" />
              ) : preview.kind === "pdf" ? (
                <iframe src={preview.url} title={preview.name} className="h-[75vh] w-full rounded-lg bg-white" />
              ) : (
                <p className="p-8 text-center text-[13px] text-[#616161]">Este archivo no se puede mostrar. Descárgalo desde el enlace del registro.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {rowError && !selected && (
        <div className="fixed bottom-4 left-1/2 z-[70] -translate-x-1/2 rounded-xl bg-[#1a1a1a] px-4 py-2.5 text-[13px] text-white shadow-lg">
          {rowError}
        </div>
      )}
    </main>
  );
}
