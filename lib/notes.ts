import "server-only";
import { createUserClient } from "./supabase/server";
import { isoDay } from "./dates";
import type { CurrentUser } from "./auth";

export type Note = {
  id: number;
  client_id: string;
  author_id: string;
  author_name: string;
  author_role: "client" | "agent";
  body: string;
  created_at: string;
  updated_at: string | null;
};

const COLUMNS = "id, client_id, author_id, author_name, author_role, body, created_at, updated_at";
export const MAX_NOTE = 2000;

/** Returns an error message, or null when the text is fine. */
export function checkBody(body: unknown): string | null {
  if (typeof body !== "string" || body.trim() === "") return "body must be a non-empty string";
  if (body.trim().length > MAX_NOTE) return `body must be ${MAX_NOTE.toLocaleString()} characters or fewer`;
  return null;
}

/** A folder's notes, newest first. Row Level Security limits this to folders the viewer may see. */
export async function listNotes(clientId: string): Promise<Note[]> {
  const supabase = await createUserClient();
  const { data, error } = await supabase
    .from("folder_notes")
    .select(COLUMNS)
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as Note[];
}

export async function getNote(id: number): Promise<Note | null> {
  const supabase = await createUserClient();
  const { data } = await supabase.from("folder_notes").select(COLUMNS).eq("id", id).maybeSingle();
  return data as Note | null;
}

/**
 * Adds a note to a client's folder, signed by the viewer.
 * A client's note also becomes a "reply" task for Marion.
 * Returns null if the viewer may not write in that folder.
 */
export async function createNote(viewer: CurrentUser, clientId: string, body: string): Promise<Note | null> {
  const supabase = await createUserClient();
  const text = body.trim();
  const { data, error } = await supabase
    .from("folder_notes")
    .insert({
      client_id: clientId,
      author_id: viewer.id,
      author_name: viewer.role === "agent" ? (viewer.fullName ?? "Marion") : (viewer.fullName ?? viewer.email),
      author_role: viewer.role,
      body: text,
    })
    .select(COLUMNS)
    .single();
  if (error) return null;

  if (viewer.role === "client") {
    const preview = text.length > 80 ? `${text.slice(0, 80)}…` : text;
    await supabase.from("agent_tasks").insert({
      client_id: viewer.id,
      kind: "client_note",
      title: `Reply to ${viewer.fullName ?? viewer.email}: "${preview}"`,
      due_on: isoDay(0),
    });
  }
  return data as Note;
}

/** Changes a note's text. Returns null if it doesn't exist or isn't the viewer's. */
export async function updateNote(id: number, body: string): Promise<Note | null> {
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("folder_notes")
    .update({ body: body.trim(), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  return data as Note | null;
}

/** Deletes a note. Returns false if it doesn't exist or isn't the viewer's. */
export async function deleteNote(id: number): Promise<boolean> {
  const supabase = await createUserClient();
  const { data } = await supabase.from("folder_notes").delete().eq("id", id).select("id");
  return (data?.length ?? 0) > 0;
}
