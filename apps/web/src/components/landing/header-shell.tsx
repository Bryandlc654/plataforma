"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Contenedor de la cabecera de las landings.
 * `transparent`: flota sobre el hero sin fondo y se vuelve sólida al hacer scroll.
 */
export function HeaderShell({ transparent = false, children }: { transparent?: boolean; children: ReactNode }) {
  const [solid, setSolid] = useState(!transparent);

  useEffect(() => {
    if (!transparent) return;
    const update = () => setSolid(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [transparent]);

  return (
    <header
      className={`${transparent ? "fixed inset-x-0" : "sticky"} top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-300 ${
        solid ? "border-white/10 bg-[#201b51]/95 backdrop-blur" : "border-transparent bg-transparent"
      }`}
    >
      {children}
    </header>
  );
}
