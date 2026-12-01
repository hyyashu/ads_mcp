"use client";

import { useState } from "react";
import styles from "./landing.module.css";
import { BrandLogo } from "@/components/brand/logos";

type Mode = "agent" | "dashboard";

/** The hero picture: an AI agent proposes a change, a person approves it. Two views of the same change. */
export function Demo() {
  const [mode, setMode] = useState<Mode>("agent");
  const [decision, setDecision] = useState<"pending" | "approved">("pending");

  return (
    <div className={styles.demo}>
      <div className={styles.seg} role="tablist" aria-label="Choose a view">
        <button role="tab" aria-selected={mode === "agent"} className={mode === "agent" ? styles.segOn : undefined} onClick={() => setMode("agent")}>
          In your AI chat
        </button>
        <button role="tab" aria-selected={mode === "dashboard"} className={mode === "dashboard" ? styles.segOn : undefined} onClick={() => setMode("dashboard")}>
          In the dashboard
        </button>
      </div>

      <div className={styles.frame}>
        {mode === "agent" ? (
          <div className={styles.chat}>
            <div className={styles.msgUser}>Which search terms wasted money in the Spring Sale campaign last month? Block the worst ones.</div>
            <div className={styles.msgAgent}>
              <p className={styles.agentHead}>
                <BrandLogo name="claude" size={16} />
                Claude · used <code>analyze_search_terms</code>
              </p>
              <p>
                14 search terms spent <b>$612</b> with no conversions in the last 30 days. The top three are below. I queued them as negative keywords; nothing changes until you approve.
              </p>
              <div className={styles.terms}>
                {[
                  ["free ad templates", "$214", "0"],
                  ["google ads jobs", "$188", "0"],
                  ["what is ppc", "$97", "0"],
                ].map(([term, cost, conv]) => (
                  <div key={term} className={styles.termRow}>
                    <span>{term}</span>
                    <span className={styles.num}>{cost}</span>
                    <span className={styles.num}>{conv} conv.</span>
                  </div>
                ))}
              </div>
            </div>
            <ApprovalCard decision={decision} onApprove={() => setDecision("approved")} onReset={() => setDecision("pending")} />
          </div>
        ) : (
          <div className={styles.dash}>
            <aside className={styles.dashNav} aria-hidden="true">
              <span className={styles.dashBrand}>JackOfAds</span>
              <span className={styles.dashOn}>Approvals <i>3</i></span>
              <span>Connections</span>
              <span>Automation rules</span>
              <span>Activity</span>
            </aside>
            <div className={styles.dashMain}>
              <p className="h4">Waiting for you</p>
              <ApprovalCard decision={decision} onApprove={() => setDecision("approved")} onReset={() => setDecision("pending")} />
              <div className={styles.queued}>
                <span>Meta Ads · Pause ad set “Retargeting 30d”</span>
                <span className="badge badge-sm badge-dot badge-warning">Pending</span>
              </div>
              <div className={styles.queued}>
                <span>Google Ads · Budget $40 → $55 a day</span>
                <span className="badge badge-sm badge-dot badge-warning">Pending</span>
              </div>
            </div>
          </div>
        )}
      </div>
      <p className={styles.demoNote}>Example account and figures.</p>
    </div>
  );
}

function ApprovalCard({ decision, onApprove, onReset }: { decision: "pending" | "approved"; onApprove: () => void; onReset: () => void }) {
  return (
    <div className={styles.approval}>
      <div className={styles.apHead}>
        <span className={styles.apLogo} aria-hidden="true">
          <BrandLogo name="google_ads" size={18} />
        </span>
        <div>
          <p className={styles.apTitle}>Add 3 negative keywords</p>
          <p className="caption">Google Ads · Spring Sale · Search</p>
        </div>
        {decision === "pending" ? <span className="badge badge-sm badge-dot badge-warning">Pending</span> : <span className="badge badge-sm badge-dot badge-success">Applied</span>}
      </div>
      <div className={styles.apRows}>
        <div>
          <span>Campaign negatives</span>
          <span>
            <s>212</s> → <b>215</b>
          </span>
        </div>
        <div>
          <span>Match type</span>
          <b>Phrase</b>
        </div>
      </div>
      <div className={styles.apFoot}>
        <p className="caption">Requested by Claude via MCP · just now</p>
        {decision === "pending" ? (
          <div className={styles.apBtns}>
            <button className={styles.apReject} onClick={onReset}>
              Reject
            </button>
            <button className={styles.apApprove} onClick={onApprove}>
              Approve
            </button>
          </div>
        ) : (
          <button className={styles.apUndo} onClick={onReset}>
            Replay
          </button>
        )}
      </div>
    </div>
  );
}
