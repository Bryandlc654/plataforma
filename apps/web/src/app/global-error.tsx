"use client";

import { useEffect } from "react";

/**
 * Último recurso: se muestra cuando falla el propio layout raíz (por ejemplo, la carga
 * de la marca). Reemplaza al layout, así que lleva su propio <html> y estilos en línea
 * para no depender de nada que pueda haber fallado.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Punto único para enviar el error al monitoreo cuando se configure (Sentry u otro).
    console.error(error);
  }, [error]);

  return (
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          background: "#ffffff",
          color: "#1f1d3a",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <main style={{ maxWidth: 440 }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Klibix no está disponible en este momento</h1>
          <p style={{ fontSize: 15, lineHeight: 1.6, color: "#4b4968", margin: 0 }}>
            Ya estamos al tanto. Vuelve a intentarlo en unos minutos.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 24,
              border: 0,
              borderRadius: 12,
              padding: "12px 24px",
              fontSize: 14,
              fontWeight: 600,
              background: "#f29200",
              color: "#201b51",
              cursor: "pointer",
            }}
          >
            Intentar de nuevo
          </button>
          {error.digest && (
            <p style={{ marginTop: 24, fontFamily: "monospace", fontSize: 12, color: "#8a88a3" }}>Código: {error.digest}</p>
          )}
        </main>
      </body>
    </html>
  );
}
