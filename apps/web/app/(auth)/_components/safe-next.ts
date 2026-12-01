/**
 * Where to go after signing in. Only same-site paths are allowed ("/approvals", not "//evil.com" or "https://…"),
 * matching the server's own check, so a link cannot send someone to another site after login.
 */
export function safeNext(value: string | undefined | null): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\") || value.length > 500) return "/dashboard";
  return value;
}
