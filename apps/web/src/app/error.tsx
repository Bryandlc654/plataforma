"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Error inesperado en una página pública o en el login. Mantiene el layout raíz
 * (marca y estilos); si falla el propio layout, responde global-error.tsx.
 */
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Punto único para enviar el error al monitoreo cuando se configure (Sentry u otro).
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-16 text-center text-[#1f1d3a]">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f29200]">Algo salió mal</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">No pudimos cargar esta página</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#4b4968]">
        Fue un error de nuestro lado. Vuelve a intentarlo; si sigue pasando, escríbenos y menciona el código de abajo.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-xl bg-[#f29200] px-6 py-3 text-sm font-semibold text-[#201b51] transition hover:bg-[#f7a41a]"
        >
          Intentar de nuevo
        </button>
        <Link
          href="/"
          className="rounded-xl border border-[#dcdbe8] px-6 py-3 text-sm font-semibold text-[#1f1d3a] transition hover:bg-[#f6f5fb]"
        >
          Ir al inicio
        </Link>
      </div>
      {error.digest && <p className="mt-8 font-mono text-xs text-[#8a88a3]">Código: {error.digest}</p>}
    </main>
  );
}
