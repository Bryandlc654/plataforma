"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Store, UtensilsCrossed } from "lucide-react";

export type PricingPlan = {
  name: string;
  price: string;
  tagline: string;
  features: string[];
  href: string;
  highlight?: boolean;
};

export type PricingGroup = { id: "shop" | "food"; label: string; plans: PricingPlan[] };

/** Precios con pestañas Shop / Food. Los planes de ambas pestañas quedan en el HTML (SEO); solo se oculta la inactiva. */
export function PricingTabs({ groups }: { groups: PricingGroup[] }) {
  const [active, setActive] = useState<PricingGroup["id"]>(groups[0].id);

  return (
    <div>
      <div className="mx-auto flex w-fit rounded-2xl bg-white/10 p-1.5 ring-1 ring-white/15" role="tablist" aria-label="Producto">
        {groups.map((g) => {
          const on = g.id === active;
          const Icon = g.id === "shop" ? Store : UtensilsCrossed;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`precios-${g.id}`}
              onClick={() => setActive(g.id)}
              className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition sm:px-7 ${
                on ? "bg-[#f29200] text-[#201b51] shadow-lg" : "text-white/75 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {g.label}
            </button>
          );
        })}
      </div>

      {groups.map((g) => (
        <div
          key={g.id}
          id={`precios-${g.id}`}
          role="tabpanel"
          hidden={g.id !== active}
          className={`mx-auto mt-10 max-w-4xl gap-6 md:grid-cols-2 ${g.id === active ? "grid" : "hidden"}`}
        >
          {g.plans.map((p) => (
            <div
              key={p.name}
              className={`relative flex flex-col rounded-[2rem] p-8 transition hover:-translate-y-1 ${
                p.highlight
                  ? "bg-white text-[#201b51] shadow-[0_30px_80px_-20px_rgba(242,146,0,0.55)] ring-[3px] ring-[#f29200]"
                  : "bg-white/[0.06] text-white ring-1 ring-white/15"
              }`}
            >
              {p.highlight ? (
                <span className="absolute -top-3.5 left-8 rounded-full bg-[#f29200] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#201b51] shadow">
                  Más elegido
                </span>
              ) : null}
              <p className="font-display text-2xl font-bold">{p.name}</p>
              <p className={`mt-1 text-sm ${p.highlight ? "text-slate-500" : "text-white/60"}`}>{p.tagline}</p>
              <p className="mt-6 flex items-end gap-1 font-display">
                <span className="text-xl font-bold">$</span>
                <span className="text-6xl font-extrabold leading-none tracking-tight">{p.price.split(".")[0]}</span>
                <span className="mb-1 flex flex-col leading-none">
                  <span className="text-xl font-bold">.{p.price.split(".")[1]}</span>
                  <span className={`text-xs font-medium ${p.highlight ? "text-slate-500" : "text-white/60"}`}>/mes</span>
                </span>
              </p>
              <Link
                href={p.href}
                className={`mt-7 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-semibold transition ${
                  p.highlight ? "bg-[#f29200] text-[#201b51] hover:bg-[#f7a41a]" : "bg-white text-[#201b51] hover:bg-white/90"
                }`}
              >
                Probar 3 días gratis <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <div className={`my-7 h-px ${p.highlight ? "bg-slate-200" : "bg-white/15"}`} />
              <p className={`text-xs font-bold uppercase tracking-wider ${p.highlight ? "text-slate-400" : "text-white/50"}`}>Incluye</p>
              <ul className="mt-4 space-y-3 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-3">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${p.highlight ? "bg-[#f29200]/15 text-[#b36b00]" : "bg-white/10 text-[#f29200]"}`}>
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
