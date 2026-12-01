"use client";

import { useState } from "react";
import { Loader2, PauseCircle, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import type { AutomationRules } from "@/lib/dashboard/types";
import { apiSend } from "@/lib/dashboard/client";
import { cn } from "@/lib/utils";

/** The workspace's automation rules, with the same fields and limits as the server's AutomationRulesSchema. */
export function RulesForm({ initial, usedToday, live = false, canEdit = true }: { initial: AutomationRules; usedToday: number; live?: boolean; canEdit?: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [rules, setRules] = useState(initial);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(rules) !== JSON.stringify(saved);
  const b = rules.budget;
  const setBudget = (patch: Partial<AutomationRules["budget"]>) => setRules((r) => ({ ...r, budget: { ...r.budget, ...patch } }));
  const clamp = (v: string, max: number) => Math.min(max, Math.max(0, Number(v) || 0));

  async function save() {
    setSaving(true);
    try {
      if (!live) {
        await new Promise((r) => setTimeout(r, 500));
        toast("Example data", { description: "Nothing was saved: the dashboard is showing example data." });
        return;
      }
      const res = await apiSend<{ rules: AutomationRules }>("/automation", "PUT", rules);
      setSaved(res.rules);
      setRules(res.rules);
      toast.success("Rules saved");
    } catch (e) {
      toast.error("Rules not saved", { description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <fieldset disabled={!canEdit} className="grid gap-4">
      {!canEdit ? <p className="rounded-xl border bg-surface-muted px-4 py-3 text-sm text-ink-muted">Only the workspace owner can change these rules.</p> : null}
      <Rule
        icon={<PauseCircle />}
        title="Pausing"
        text="Pause campaigns, ad groups, ads or keywords. Pausing only stops spend."
        on={rules.pause.enabled}
        onChange={(v) => setRules((r) => ({ ...r, pause: { enabled: v } }))}
      />

      <Rule icon={<Wallet />} title="Daily budget changes" text="Raise a daily budget within both limits below. Larger increases still wait for you." on={b.enabled} onChange={(v) => setBudget({ enabled: v })}>
        <div className={cn("grid gap-4 border-t p-5 sm:grid-cols-2", !b.enabled && "pointer-events-none opacity-50")} aria-disabled={!b.enabled}>
          <div className="grid gap-2">
            <Label htmlFor="pct">Largest increase, percent</Label>
            <div className="relative">
              <Input id="pct" type="number" inputMode="decimal" min={0} max={100} value={b.max_increase_pct} onChange={(e) => setBudget({ max_increase_pct: clamp(e.target.value, 100) })} className="pr-8" />
              <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-ink-muted">%</span>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="amt">Largest increase, amount</Label>
            <div className="relative">
              <Input id="amt" type="number" inputMode="decimal" min={0} max={1_000_000} value={b.max_increase_amount} onChange={(e) => setBudget({ max_increase_amount: clamp(e.target.value, 1_000_000) })} className="pr-28" />
              <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-ink-muted">account currency</span>
            </div>
          </div>
          <p className="text-sm text-ink-muted sm:col-span-2">
            Example: a $40 budget may rise to <b className="font-medium text-ink">${Math.min(40 * (1 + b.max_increase_pct / 100), 40 + b.max_increase_amount).toFixed(2)}</b> without approval.
          </p>
          <div className="flex items-center gap-2.5 sm:col-span-2">
            <Checkbox id="dec" checked={b.allow_decrease} onCheckedChange={(v) => setBudget({ allow_decrease: v === true })} />
            <Label htmlFor="dec" className="font-normal text-ink">
              Also allow budget decreases
            </Label>
          </div>
        </div>
      </Rule>

      <section className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_200px] sm:items-center">
        <div>
          <h2 className="text-[17px] font-medium tracking-[-0.34px] text-ink">Daily limit</h2>
          <p className="text-sm text-ink-muted">At most this many changes are approved by rules each day (UTC). The rest wait for you.</p>
          <div className="mt-3 flex items-center gap-3 text-sm text-ink-muted">
            <Progress value={(usedToday / Math.max(1, rules.max_auto_per_day)) * 100} className="h-2 max-w-[220px]" />
            {usedToday} of {rules.max_auto_per_day} used today
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="max">Changes per day</Label>
          <Input id="max" type="number" min={0} max={500} value={rules.max_auto_per_day} onChange={(e) => setRules((r) => ({ ...r, max_auto_per_day: Math.round(clamp(e.target.value, 500)) }))} />
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        {dirty ? <span className="text-sm text-ink-muted">Unsaved changes</span> : null}
        <Button variant="outline" disabled={!dirty || saving} onClick={() => setRules(saved)}>
          Reset
        </Button>
        <Button disabled={!dirty || saving} onClick={save}>
          {saving ? <Loader2 className="animate-spin" /> : null} Save rules
        </Button>
      </div>
    </fieldset>
  );
}

function Rule({ icon, title, text, on, onChange, children }: { icon: React.ReactNode; title: string; text: string; on: boolean; onChange: (v: boolean) => void; children?: React.ReactNode }) {
  const id = `rule-${title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <section className="rounded-xl border bg-card" aria-labelledby={id}>
      <div className="flex items-start gap-4 p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brand-wash text-brand [&_svg]:size-5">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 id={id} className="text-[17px] font-medium tracking-[-0.34px] text-ink">
            {title}
          </h2>
          <p className="text-sm text-ink-muted">{text}</p>
        </div>
        <Switch checked={on} onCheckedChange={onChange} aria-labelledby={id} />
      </div>
      {children}
    </section>
  );
}
