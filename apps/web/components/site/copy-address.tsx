"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** The MCP address with a Copy button: the one thing a visitor needs to connect an AI app. */
export function CopyAddress({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* Clipboard blocked: the address stays selectable. */
    }
  };
  return (
    <div className="flex min-w-0 items-center gap-1 rounded-xl border bg-bg p-1 pl-4 focus-within:border-brand">
      <code className="min-w-0 flex-1 truncate text-[12.5px] text-ink-strong select-all sm:text-[14px]">{value}</code>
      <button
        type="button"
        onClick={copy}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-on-brand outline-offset-2 hover:bg-ink hover:text-bg focus-visible:outline-2 focus-visible:outline-brand"
        aria-live="polite"
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
