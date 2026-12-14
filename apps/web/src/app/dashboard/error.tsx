"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Error inesperado dentro del panel. Se muestra en el área de contenido, así que el
 * menú lateral sigue disponible para ir a otra sección sin recargar.
 */
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Punto único para enviar el error al monitoreo cuando se configure (Sentry u otro).
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">No pudimos cargar esta sección</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Tus datos están a salvo. Vuelve a intentarlo o entra a otra sección desde el menú. Si sigue pasando, escríbenos a
          soporte con el código de abajo.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            Intentar de nuevo
          </button>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Ir al inicio del panel
          </Link>
        </div>
        {error.digest && <p className="mt-6 font-mono text-xs text-slate-400">Código: {error.digest}</p>}
      </div>
    </div>
  );
}
