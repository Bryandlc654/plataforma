"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import {
  CREDENTIAL_TYPES,
  DOCUMENT_TYPES,
  JobMe,
  STATUS_META,
  unwrap,
} from "@/lib/job";

const card = "rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_0_rgba(0,0,0,0.07)]";

export default function JobVerificationPage() {
  const [me, setMe] = useState<JobMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setMe(unwrap<JobMe>(await api.get("/job/me")));
      } catch (e: any) {
        setError(e?.response?.data?.message || "No pudimos cargar tu verificación.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[900px] animate-pulse p-4 sm:p-6">
        <div className="mb-6 h-8 w-56 rounded-lg bg-[#e3e3e3]" />
        <div className={`${card} h-40`} />
      </main>
    );
  }

  if (error || !me) {
    return (
      <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
        <div className={`${card} p-6 text-[13px] text-[#8e0b21]`}>{error || "No pudimos cargar tu verificación."}</div>
      </main>
    );
  }

  if (!me.profile) {
    return (
      <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
        <section className={`${card} p-6`}>
          <h1 className="page-title">Verificación</h1>
          <p className="page-subtitle">Primero elige si vas a ofrecer tus servicios o a contratar talento.</p>
          <Link href="/dashboard/job" className="btn-primary mt-4 inline-flex">Crear mi perfil</Link>
        </section>
      </main>
    );
  }

  const identity = me.identity;
  const identityMeta = STATUS_META[me.profile.identityStatus] || STATUS_META.none;
  const credentials = me.credentials || [];
  const verified = credentials.filter((c) => c.status === "verified").length;

  return (
    <main className="mx-auto w-full max-w-[900px] p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-title">Verificación</h1>
          <p className="page-subtitle">Revisa el estado de tu correo, tu identidad y tus certificaciones.</p>
        </div>
        <Link href="/dashboard/job" className="btn-secondary whitespace-nowrap">Ir a mi perfil</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <section className={`${card} p-5`}>
          <p className="text-[13px] font-medium text-[#616161]">Correo</p>
          <p className="mt-1 text-[15px] font-semibold text-[#303030]">{me.email || "—"}</p>
          <span className={`badge mt-2 ${me.emailVerified ? "badge-success" : "badge-warning"}`}>
            {me.emailVerified ? "Verificado" : "Sin verificar"}
          </span>
        </section>
        <section className={`${card} p-5`}>
          <p className="text-[13px] font-medium text-[#616161]">Identidad</p>
          <p className="mt-1 text-[15px] font-semibold text-[#303030]">{identity ? `${DOCUMENT_TYPES[identity.documentType] || identity.documentType} ·••${identity.documentLast4}` : "Sin enviar"}</p>
          <span className={`badge mt-2 ${identityMeta.badge}`}>{identityMeta.label}</span>
        </section>
        <section className={`${card} p-5`}>
          <p className="text-[13px] font-medium text-[#616161]">Certificaciones</p>
          <p className="mt-1 text-[15px] font-semibold text-[#303030]">{verified} de {credentials.length} verificadas</p>
          <span className={`badge mt-2 ${verified > 0 ? "badge-success" : ""}`}>{verified > 0 ? "Con insignia" : "Sin insignia"}</span>
        </section>
      </div>

      {identity && identity.status === "rejected" && identity.reviewNote && (
        <section className={`${card} mt-4 border border-red-200 p-5`}>
          <h2 className="text-[15px] font-semibold text-[#303030]">Identidad rechazada</h2>
          <p className="mt-1 text-[13px] text-[#8e0b21]">{identity.reviewNote}</p>
          <Link href="/dashboard/job#identidad" className="btn-primary mt-3 inline-flex">Volver a enviar</Link>
        </section>
      )}

      {me.profile.identityStatus === "none" && (
        <section className={`${card} mt-4 p-5`}>
          <h2 className="text-[15px] font-semibold text-[#303030]">Aún no verificaste tu identidad</h2>
          <p className="mt-1 text-[13px] text-[#616161]">La verificación genera confianza y es necesaria para contratar o recibir proyectos.</p>
          <Link href="/dashboard/job#identidad" className="btn-primary mt-3 inline-flex">Verificar mi identidad</Link>
        </section>
      )}

      <section className={`${card} mt-4 overflow-hidden`}>
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#303030]">Certificaciones</h2>
            <p className="text-[13px] text-[#616161]">Klibix revisa cada documento antes de aprobarlo.</p>
          </div>
          {me.profile.role === "freelancer" && <Link href="/dashboard/job#certificaciones" className="text-[13px] font-medium text-[#005bd3] hover:underline">Agregar</Link>}
        </div>
        {credentials.length === 0 ? (
          <p className="border-t border-[#ebebeb] px-5 py-8 text-center text-[13px] text-[#8a8a8a]">Todavía no registraste certificaciones.</p>
        ) : (
          <ul className="divide-y divide-[#ebebeb] border-t border-[#ebebeb]">
            {credentials.map((c) => {
              const st = STATUS_META[c.status] || STATUS_META.pending;
              return (
                <li key={c.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#303030]">{c.title}</p>
                    <p className="text-[12px] text-[#616161]">{c.issuer} · {CREDENTIAL_TYPES[c.type] || c.type}</p>
                    {c.status === "rejected" && c.reviewNote && <p className="mt-1 text-[12px] text-[#8e0b21]">{c.reviewNote}</p>}
                    {c.credentialUrl && <a href={c.credentialUrl} target="_blank" rel="noreferrer" className="text-[12px] text-[#005bd3] hover:underline">Ver enlace de verificación</a>}
                  </div>
                  <span className={`badge ${st.badge} self-start`}>{st.label}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
