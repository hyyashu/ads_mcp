"use client";

import { useState } from "react";
import { calculatorBySlug } from "@/lib/site/calculators";

/** The interactive part of a calculator page: inputs on the left, results that update as you type. */
export function CalculatorWidget({ slug }: { slug: string }) {
  const calc = calculatorBySlug(slug)!;
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(calc.inputs.map((i) => [i.key, String(i.initial)])));
  const nums = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim() === "" ? NaN : Number(v.replace(/,/g, ""))]));
  const results = calc.compute(nums);
  return (
    <div className="grid gap-6 rounded-2xl border bg-surface p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form className="grid content-start gap-5" onSubmit={(e) => e.preventDefault()}>
        {calc.inputs.map((i) => (
          <label key={i.key} className="grid gap-1.5">
            <span className="font-medium text-ink">{i.label}</span>
            <span className="flex items-center rounded-lg border bg-bg focus-within:border-brand">
              <input
                inputMode="decimal"
                value={values[i.key]}
                onChange={(e) => setValues((v) => ({ ...v, [i.key]: e.target.value }))}
                className="w-full min-w-0 bg-transparent px-3 py-2.5 text-lg text-ink-strong outline-none"
                aria-describedby={i.hint ? `${i.key}-hint` : undefined}
              />
              {i.unit === "percent" ? <span className="pr-3 text-ink-muted">%</span> : null}
            </span>
            {i.hint ? (
              <span id={`${i.key}-hint`} className="text-sm text-ink-muted">
                {i.hint}
              </span>
            ) : null}
          </label>
        ))}
        {calc.inputs.some((i) => i.unit === "money") ? <p className="text-sm text-ink-subtle">Amounts in any currency; results are in the same currency.</p> : null}
      </form>
      <div className="grid content-start gap-3 rounded-xl bg-brand-wash p-5" aria-live="polite">
        {results.map((r, idx) => (
          <div key={r.label} className={idx === 0 ? "pb-2" : "border-t border-brand/15 pt-3"}>
            <p className="text-sm font-medium text-ink-muted">{r.label}</p>
            <p className={idx === 0 ? "text-[40px] leading-tight font-medium tracking-[-0.04em] text-ink-strong" : "text-2xl font-medium text-ink-strong"}>{r.value}</p>
            {r.note ? <p className="text-sm text-ink-muted">{r.note}</p> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
