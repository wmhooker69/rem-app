"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import { isoDay } from "@/lib/dates";

export type NoteState = { error?: string; sent?: number };

/** Adds a note to a client's folder. A client's note becomes a task for Marion. */
export async function addNote(clientId: string, prev: NoteState, formData: FormData): Promise<NoteState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const body = String(formData.get("body") ?? "").trim();
  if (!body) return { error: "Please write a note first." };
  if (body.length > 2000) return { error: "Please keep notes under 2,000 characters." };

  const supabase = await createUserClient();
  const { error } = await supabase.from("folder_notes").insert({
    client_id: clientId,
    author_id: user.id,
    author_name: user.role === "agent" ? (user.fullName ?? "Marion") : (user.fullName ?? user.email),
    author_role: user.role,
    body,
  });
  if (error) return { error: "Couldn't save your note. Please try again." };

  if (user.role === "client") {
    const preview = body.length > 80 ? `${body.slice(0, 80)}…` : body;
    await supabase.from("agent_tasks").insert({
      client_id: user.id,
      kind: "client_note",
      title: `Reply to ${user.fullName ?? user.email}: "${preview}"`,
      due_on: isoDay(0),
    });
  }

  refresh();
  return { sent: (prev.sent ?? 0) + 1 };
}
