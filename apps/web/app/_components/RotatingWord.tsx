"use client";

import { useEffect, useState } from "react";
import styles from "./landing.module.css";

/** The hero's highlighted agent name. Cycles through the words; static for reduced motion. */
export function RotatingWord({ words, intervalMs = 2200 }: { words: string[]; intervalMs?: number }) {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % words.length), intervalMs);
    return () => window.clearInterval(id);
  }, [words.length, intervalMs]);

  return (
    <span className={styles.hl} aria-label={words.join(", ")}>
      <span key={i} className={styles.hlWord} aria-hidden="true">
        {words[i]}
      </span>
    </span>
  );
}
