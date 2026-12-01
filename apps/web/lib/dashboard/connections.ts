import type { ConnectedAccount, Connection, Platform } from "./types";

export interface PlatformSummary {
  /** active: at least one working sign-in with accounts. needs_reauth: accounts exist but every sign-in behind them expired. none: nothing connected. */
  status: "active" | "needs_reauth" | "none";
  accounts: ConnectedAccount[];
  /** The sign-ins that still hold accounts, newest first. Empty ones (left behind when accounts moved to a newer sign-in) are left out. */
  connections: Connection[];
}

/**
 * One summary per platform. A platform can have several connections: every Connect creates a new one, and reconnecting
 * moves the accounts onto the newest, leaving older ones empty (and often expired). Looking at only one connection per
 * platform showed "Reconnect" for a platform whose accounts were working fine on a newer sign-in.
 */
export function summarizeConnections(connections: Connection[]): Map<Platform, PlatformSummary> {
  const out = new Map<Platform, PlatformSummary>();
  for (const c of connections) {
    const s = out.get(c.platform) ?? { status: "none", accounts: [], connections: [] };
    if (c.accounts.length) {
      s.connections.push(c);
      s.accounts.push(...c.accounts);
      if (c.status === "active") s.status = "active";
      else if (c.status === "needs_reauth" && s.status !== "active") s.status = "needs_reauth";
    }
    out.set(c.platform, s);
  }
  return out;
}
