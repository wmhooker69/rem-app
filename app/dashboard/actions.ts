"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import { isoDay } from "@/lib/dates";
import type { DeliveryStatus, TaskKind } from "@/lib/types";

async function signedInClient() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return { user, supabase: await createUserClient() };
}

/** Favorite, remove, or restore a home. RLS only lets clients change their own. */
export async function setDeliveryStatus(deliveryId: number, status: DeliveryStatus) {
  const { user, supabase } = await signedInClient();
  await supabase
    .from("deliveries")
    .update({ status })
    .eq("id", deliveryId)
    .eq("user_id", user.id);
  refresh();
}

export type ShowingState = { error?: string; done?: boolean };

/** Asks Marion for a showing, favorites the home, and adds a task for her. */
export async function requestShowing(
  deliveryId: number,
  listingId: number,
  address: string,
  _prev: ShowingState,
  formData: FormData,
): Promise<ShowingState> {
  const { user, supabase } = await signedInClient();
  const preferredTimes = String(formData.get("preferred_times") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  if (!preferredTimes) {
    return { error: "Please tell Marion a few days and times that work for you." };
  }

  const { error } = await supabase.from("showing_requests").insert({
    user_id: user.id,
    listing_id: listingId,
    preferred_times: preferredTimes,
    note: note || null,
  });
  if (error) return { error: `Couldn't send your request: ${error.message}` };

  await supabase.from("agent_tasks").insert({
    client_id: user.id,
    listing_id: listingId,
    kind: "showing_request" satisfies TaskKind,
    title: `Schedule showing: ${address} for ${user.fullName ?? user.email} (${preferredTimes})`,
    due_on: isoDay(0),
  });
  await supabase
    .from("deliveries")
    .update({ status: "favorite" })
    .eq("id", deliveryId)
    .eq("user_id", user.id);

  refresh();
  return { done: true };
}

/** Stops or restarts the daily homes. Pausing lets Marion know to check in. */
export async function setPushesPaused(paused: boolean) {
  const { user, supabase } = await signedInClient();
  await supabase
    .from("search_criteria")
    .update({ pushes_paused: paused })
    .eq("user_id", user.id);

  if (paused) {
    await supabase.from("agent_tasks").insert({
      client_id: user.id,
      kind: "pushes_paused" satisfies TaskKind,
      title: `Check in: ${user.fullName ?? user.email} paused daily homes`,
      due_on: isoDay(2),
    });
  }
  refresh();
}
