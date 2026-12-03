import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { checkBody, deleteNote, getNote, updateNote } from "@/lib/notes";

const noStore = { "Cache-Control": "private, no-store" };
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: noStore });
const notFound = (id: string) => json({ error: `Note "${id}" not found` }, 404);

/** "12" → 12; anything else → null */
function toId(raw: string) {
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** GET /api/notes/:id  → 200 note */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/notes/[id]">) {
  if (!(await getCurrentUser())) return json({ error: "Please log in." }, 401);
  const { id } = await ctx.params;
  const noteId = toId(id);
  const note = noteId && (await getNote(noteId));
  return note ? json(note) : notFound(id);
}

/** PATCH /api/notes/:id  { body }  → 200 note. Only the author may edit. */
export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/notes/[id]">) {
  if (!(await getCurrentUser())) return json({ error: "Please log in." }, 401);
  const { id } = await ctx.params;
  const noteId = toId(id);
  if (!noteId) return notFound(id);

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return json({ error: "Request body must be valid JSON" }, 400);
  }
  const body = (input as { body?: unknown } | null)?.body;
  const problem = checkBody(body);
  if (problem) return json({ error: problem }, 400);

  // Not found and "not yours" look the same, so ids can't be probed.
  const note = await updateNote(noteId, body as string);
  return note ? json(note) : notFound(id);
}

/** DELETE /api/notes/:id  → 204. Only the author may delete. */
export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/notes/[id]">) {
  if (!(await getCurrentUser())) return json({ error: "Please log in." }, 401);
  const { id } = await ctx.params;
  const noteId = toId(id);
  if (!noteId || !(await deleteNote(noteId))) return notFound(id);
  return new Response(null, { status: 204, headers: noStore });
}
