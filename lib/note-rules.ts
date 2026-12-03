/** Note rules shared by the browser (instant inline errors) and the API. */
export const MAX_NOTE = 2000;

/** Returns an error message, or null when the text is fine. */
export function checkBody(body: unknown): string | null {
  if (typeof body !== "string" || body.trim() === "") return "Please write a note first.";
  const length = body.trim().length;
  if (length > MAX_NOTE)
    return `Notes can be up to ${MAX_NOTE.toLocaleString()} characters (this one is ${length.toLocaleString()}).`;
  return null;
}
