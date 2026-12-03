import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { checkBody, createNote, listNotes } from "@/lib/notes";

const noStore = { "Cache-Control": "private, no-store" };
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: noStore });

/**
 * GET /api/notes?clientId=…  → 200 [notes], newest first
 * A client may read only their own folder; the agent may read any.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return json({ error: "Please log in." }, 401);

  const clientId = request.nextUrl.searchParams.get("clientId");
  if (!clientId) return json({ error: "clientId is required" }, 400);
  if (user.role !== "agent" && clientId !== user.id) return json({ error: "That folder isn't yours." }, 403);

  return json(await listNotes(clientId));
}

/**
 * POST /api/notes  { clientId, body }  → 201 note
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return json({ error: "Please log in." }, 401);

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return json({ error: "Request body must be valid JSON" }, 400);
  }
  const { clientId, body } = (input ?? {}) as { clientId?: unknown; body?: unknown };
  if (typeof clientId !== "string" || !clientId) return json({ error: "clientId is required" }, 400);
  const problem = checkBody(body);
  if (problem) return json({ error: problem }, 400);
  if (user.role !== "agent" && clientId !== user.id) return json({ error: "That folder isn't yours." }, 403);

  const note = await createNote(user, clientId, body as string);
  if (!note) return json({ error: "Couldn't save the note." }, 403);
  return json(note, 201);
}
