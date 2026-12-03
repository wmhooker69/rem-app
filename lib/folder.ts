import "server-only";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "./auth";
import { createUserClient } from "./supabase/server";
import { describeCriteria } from "./criteria-summary";
import type { DeliveryStatus, Listing, SearchCriteria } from "./types";

export type FolderHome = {
  listing: Listing;
  status: DeliveryStatus | null;
  showing: { status: string; preferred_times: string; note: string | null; created_at: string } | null;
};

export type FolderNote = {
  id: number;
  author_name: string;
  author_role: "client" | "agent";
  body: string;
  created_at: string;
};

export type FolderTask = { id: number; kind: string; title: string; due_on: string };

/**
 * Everything in one client's folder. A client may open only their own
 * folder; Marion may open any. RLS enforces the same rule in the database.
 */
export async function getFolder(clientId: string) {
  const viewer = await getCurrentUser();
  if (!viewer) redirect("/login");
  if (viewer.role !== "agent" && viewer.id !== clientId) redirect(`/folder/${viewer.id}`);
  const isAgent = viewer.role === "agent";

  const supabase = await createUserClient();
  const [profile, criteria, deliveries, showings, notes, tasks] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, phone, role, created_at").eq("id", clientId).maybeSingle(),
    supabase.from("search_criteria").select("*").eq("user_id", clientId).maybeSingle<SearchCriteria>(),
    supabase
      .from("deliveries")
      .select("status, listing:listings(*)")
      .eq("user_id", clientId)
      .eq("status", "favorite")
      .returns<{ status: DeliveryStatus; listing: Listing }[]>(),
    supabase
      .from("showing_requests")
      .select("status, preferred_times, note, created_at, listing:listings(*)")
      .eq("user_id", clientId)
      .order("created_at", { ascending: false })
      .returns<(NonNullable<FolderHome["showing"]> & { listing: Listing })[]>(),
    supabase
      .from("folder_notes")
      .select("id, author_name, author_role, body, created_at")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false })
      .returns<FolderNote[]>(),
    isAgent
      ? supabase
          .from("agent_tasks")
          .select("id, kind, title, due_on")
          .eq("client_id", clientId)
          .eq("done", false)
          .order("due_on")
          .returns<FolderTask[]>()
      : Promise.resolve({ data: [] as FolderTask[] }),
  ]);

  if (!profile.data || profile.data.role !== "client") notFound();

  // Homes in play: showing requests first (newest), then other favorites.
  const homes = new Map<number, FolderHome>();
  for (const s of showings.data ?? []) {
    if (homes.has(s.listing.id)) continue;
    const { listing, ...showing } = s;
    homes.set(listing.id, { listing, status: "favorite", showing });
  }
  for (const d of deliveries.data ?? []) {
    if (!homes.has(d.listing.id)) homes.set(d.listing.id, { listing: d.listing, status: d.status, showing: null });
  }

  return {
    viewer,
    isAgent,
    client: profile.data,
    criteria: criteria.data,
    search: criteria.data ? describeCriteria(criteria.data) : null,
    homes: [...homes.values()],
    notes: notes.data ?? [],
    tasks: tasks.data ?? [],
  };
}
