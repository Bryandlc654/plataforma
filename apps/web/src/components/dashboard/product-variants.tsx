"use client";

import { useState } from "react";

export interface ProductVariant {
  id?: string;
  options: Array<{ name: string; value: string }>;
  title?: string;
  price: string | number | null;
  stock: string | number;
  sku?: string | null;
  isActive?: boolean;
}

const MAX_VARIANTS = 100;
const MAX_OPTIONS = 3;

interface Option {
  name: string;
  values: string[];
}

const keyOf = (values: string[]) => values.map((v) => v.toLowerCase()).join("|");

function readOptions(variants: ProductVariant[]): Option[] {
  const out: Option[] = [];
  for (const v of variants) {
    v.options.forEach((o, i) => {
      const opt = (out[i] ||= { name: o.name, values: [] });
      if (!opt.values.includes(o.value)) opt.values.push(o.value);
    });
  }
  return out;
}

/** Todas las combinaciones de las opciones, conservando lo ya escrito en las que siguen existiendo. */
function combine(options: Option[], current: ProductVariant[]): ProductVariant[] {
  const ready = options.filter((o) => o.name.trim() && o.values.length);
  if (!ready.length) return [];
  const known = new Map(current.map((v) => [keyOf(v.options.map((o) => o.value)), v]));
  const combos = ready.reduce<string[][]>((acc, o) => acc.flatMap((c) => o.values.map((v) => [...c, v])), [[]]);
  return combos.map((values) => ({
    ...(known.get(keyOf(values)) || { price: "", stock: 0, isActive: true }),
    options: values.map((value, i) => ({ name: ready[i].name.trim(), value })),
  }));
}

/** Variantes de un producto (talla, color...): cada combinación con su stock y, si cambia, su precio. */
export function ProductVariants({ value, onChange, currency }: { value: ProductVariant[]; onChange: (v: ProductVariant[]) => void; currency: string }) {
  const [options, setOptions] = useState<Option[]>(() => readOptions(value));
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [error, setError] = useState("");

  const apply = (next: Option[]) => {
    const total = next.reduce((n, o) => n * Math.max(1, o.values.length), 1);
    if (total > MAX_VARIANTS) {
      setError(`Son demasiadas combinaciones: el máximo es ${MAX_VARIANTS}.`);
      return;
    }
    setError("");
    setOptions(next);
    onChange(combine(next, value));
  };

  const addValues = (i: number) => {
    const typed = (drafts[i] || "").split(",").map((v) => v.trim().slice(0, 60)).filter(Boolean);
    if (!typed.length) return;
    const seen = new Set(options[i].values.map((v) => v.toLowerCase()));
    const fresh = typed.filter((v) => !seen.has(v.toLowerCase()) && !!seen.add(v.toLowerCase()));
    setDrafts({ ...drafts, [i]: "" });
    apply(options.map((o, j) => (j === i ? { ...o, values: [...o.values, ...fresh] } : o)));
  };

  const patch = (i: number, data: Partial<ProductVariant>) => onChange(value.map((v, j) => (j === i ? { ...v, ...data } : v)));

  return (
    <div className="rounded-xl border border-[#e6e4ef] bg-[#fafafa] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[#303030]">Variantes</p>
          <p className="text-xs text-[#8a8a8a]">Tallas, colores o tamaños. Cada combinación tiene su propio stock.</p>
        </div>
        {options.length < MAX_OPTIONS && (
          <button
            type="button"
            className="btn-ghost text-sm"
            onClick={() => setOptions([...options, { name: ["Talla", "Color", ""].find((n) => !options.some((o) => o.name === n)) || "", values: [] }])}
          >
            + Agregar opción
          </button>
        )}
      </div>

      {options.map((o, i) => (
        <div key={i} className="mt-3 rounded-lg border border-[#e6e4ef] bg-white p-3">
          <div className="grid gap-2 sm:grid-cols-[160px_1fr_auto]">
            <input
              className="input-field"
              aria-label="Nombre de la opción"
              placeholder="Talla"
              maxLength={40}
              value={o.name}
              onChange={(e) => apply(options.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
            />
            <div className="flex gap-2">
              <input
                className="input-field"
                aria-label={`Valores de ${o.name || "la opción"}`}
                placeholder={/color/i.test(o.name) ? "Negro, Blanco (separados por comas)" : "S, M, L (separados por comas)"}
                value={drafts[i] || ""}
                onChange={(e) => setDrafts({ ...drafts, [i]: e.target.value })}
                onBlur={() => addValues(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addValues(i);
                  }
                }}
              />
              <button type="button" className="btn-ghost text-sm" onClick={() => addValues(i)}>Añadir</button>
            </div>
            <button
              type="button"
              className="text-xs font-semibold text-[#c04b4b] hover:underline"
              onClick={() => {
                setDrafts({});
                apply(options.filter((_, j) => j !== i));
              }}
            >
              Quitar
            </button>
          </div>
          {o.values.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {o.values.map((v) => (
                <span key={v} className="inline-flex items-center gap-1 rounded-full bg-[#f1f1f4] px-2.5 py-1 text-xs font-medium text-[#303030]">
                  {v}
                  <button
                    type="button"
                    aria-label={`Quitar ${v}`}
                    className="text-[#8a8a8a] hover:text-red-600"
                    onClick={() => apply(options.map((x, j) => (j === i ? { ...x, values: x.values.filter((y) => y !== v) } : x)))}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      ))}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      {value.length > 0 && (
        <div className="mt-3 overflow-x-auto rounded-lg border border-[#e6e4ef] bg-white">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-[#efeff2] text-left text-[11px] font-semibold uppercase tracking-wider text-[#8a8a8a]">
                <th className="px-3 py-2">Variante</th>
                <th className="px-3 py-2">Stock</th>
                <th className="px-3 py-2">Precio ({currency})</th>
                <th className="px-3 py-2">Código</th>
                <th className="px-3 py-2">Se vende</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f1f4]">
              {value.map((v, i) => {
                const title = v.options.map((o) => o.value).join(" / ");
                return (
                  <tr key={title}>
                    <td className="px-3 py-2 font-medium text-[#303030]">{title}</td>
                    <td className="px-3 py-2"><input aria-label={`Stock de ${title}`} className="input-field w-24" type="number" min="0" step="1" value={v.stock ?? ""} onChange={(e) => patch(i, { stock: e.target.value })} /></td>
                    <td className="px-3 py-2"><input aria-label={`Precio de ${title}`} className="input-field w-28" type="number" min="0" step="0.01" placeholder="El mismo" value={v.price ?? ""} onChange={(e) => patch(i, { price: e.target.value })} /></td>
                    <td className="px-3 py-2"><input aria-label={`Código de ${title}`} className="input-field w-28" maxLength={60} placeholder="Opcional" value={v.sku ?? ""} onChange={(e) => patch(i, { sku: e.target.value })} /></td>
                    <td className="px-3 py-2"><input aria-label={`Vender ${title}`} type="checkbox" checked={v.isActive !== false} onChange={(e) => patch(i, { isActive: e.target.checked })} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
