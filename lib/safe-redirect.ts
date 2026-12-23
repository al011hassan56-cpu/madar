/**
 * Validates an optional post-login redirect target.
 * Accepts ONLY same-origin relative paths (e.g. "/orders/abc#participate").
 * Blocks protocol-relative ("//evil.com"), absolute URLs, backslashes, and control chars.
 */
export function sanitizeNextPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 250) return null;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (trimmed.includes("\\") || /[\r\n\t]/.test(trimmed)) return null;
  if (trimmed.startsWith("/auth/")) return null;
  return trimmed;
}
