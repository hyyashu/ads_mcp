/**
 * Changes from the browser: JSON to the server's /api on this same origin (the proxy forwards /api to the server).
 * The server checks the session cookie and that the request comes from this site.
 */
export async function apiSend<T = unknown>(path: string, method: "POST" | "PUT", body: unknown = {}): Promise<T> {
  const res = await fetch(`/api${path}`, { method, headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body) });
  if (res.status === 401) {
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    throw new Error("Your session expired. Sign in again.");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status}).`);
  return data as T;
}
