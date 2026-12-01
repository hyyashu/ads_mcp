"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiSend } from "@/lib/dashboard/client";
import { type AccountLink, type LinkedAccount, PLATFORM_LABEL } from "@/lib/dashboard/types";
import { PlatformMark } from "../_components/platform-mark";

/**
 * Links between accounts of different products (an ad account and its Search Console site, GA4 property or Tag Manager
 * container). Tools that combine data use them to know which accounts belong together.
 */
export function LinksCard({ links, accounts, canManage, live }: { links: AccountLink[]; accounts: LinkedAccount[]; canManage: boolean; live: boolean }) {
  const router = useRouter();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [busy, setBusy] = useState(false);
  const label = (x: LinkedAccount | null) => (x ? `${x.name} (${PLATFORM_LABEL[x.platform]})` : "Account no longer connected");
  const platformOf = (id: string) => accounts.find((x) => x.id === id)?.platform;

  async function link() {
    if (!live) return void toast("Example data", { description: "Linking works once the dashboard is connected to your workspace." });
    setBusy(true);
    try {
      await apiSend("/links", "POST", { account_a: a, account_b: b });
      toast.success("Accounts linked");
      setA("");
      setB("");
      router.refresh();
    } catch (e) {
      toast.error("Not linked", { description: e instanceof Error ? e.message : "Please try again." });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!live) return void toast("Example data", { description: "Removing works once the dashboard is connected to your workspace." });
    try {
      await apiSend(`/links/${encodeURIComponent(id)}/remove`, "POST");
      toast.success("Link removed");
      router.refresh();
    } catch (e) {
      toast.error("Couldn't remove the link", { description: e instanceof Error ? e.message : "Please try again." });
    }
  }

  const picker = (value: string, set: (v: string) => void, other: string, labelText: string) => (
    <Select value={value} onValueChange={set}>
      <SelectTrigger className="w-full bg-surface" aria-label={labelText}>
        <SelectValue placeholder={labelText} />
      </SelectTrigger>
      <SelectContent>
        {accounts
          .filter((x) => x.id !== other && (!other || x.platform !== platformOf(other)))
          .map((x) => (
            <SelectItem key={x.id} value={x.id}>
              {x.name} · {PLATFORM_LABEL[x.platform]}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );

  return (
    <section className="mt-8 rounded-xl border bg-card p-5" aria-labelledby="links-title">
      <h2 id="links-title" className="text-[17px] font-medium tracking-[-0.34px] text-ink">
        Linked accounts
      </h2>
      <p className="mt-0.5 text-sm text-ink-muted">Link an ad account to its Search Console site, Bing site, GA4 property and Tag Manager container, so tools that combine them know which belong together.</p>

      {links.length ? (
        <ul className="mt-4 divide-y rounded-lg border">
          {links.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              {l.a ? <PlatformMark platform={l.a.platform} size={26} /> : null}
              <span className="text-ink">{label(l.a)}</span>
              <ArrowLeftRight className="size-4 text-ink-subtle" />
              {l.b ? <PlatformMark platform={l.b.platform} size={26} /> : null}
              <span className="flex-1 text-ink">{label(l.b)}</span>
              {canManage ? (
                <Button size="sm" variant="ghost" className="text-danger hover:text-danger" onClick={() => remove(l.id)} aria-label="Remove link">
                  <X /> Remove
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-lg border border-dashed px-4 py-3 text-sm text-ink-muted">No links yet.</p>
      )}

      {canManage ? (
        accounts.length >= 2 ? (
          <div className="mt-4 grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto]">
            {picker(a, setA, b, "Choose an account")}
            <ArrowLeftRight className="mx-auto size-4 text-ink-subtle" />
            {picker(b, setB, a, "Choose the account to link")}
            <Button onClick={link} disabled={!a || !b || busy}>
              {busy ? <Loader2 className="animate-spin" /> : null} Link
            </Button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">Connect at least two accounts of different products to link them.</p>
        )
      ) : null}
    </section>
  );
}
