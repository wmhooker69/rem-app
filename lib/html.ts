/**
 * Escapes text for use inside HTML we build by hand (only the daily email;
 * React escapes everything on our pages). Covers element text and quoted
 * attribute values.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
