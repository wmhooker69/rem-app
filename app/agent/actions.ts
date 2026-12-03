"use server";

import { refresh } from "next/cache";
import { requireAgent } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import { runDailyBatch, type BatchSummary } from "@/lib/batch";
import { createNote } from "@/lib/notes";
import { sendShowingClosedEmail } from "@/lib/email";
import { homePlace } from "@/lib/format";
import { closeMessage, closedStatus } from "@/lib/showing-rules";
import {
  SHOWING_CLOSE_REASONS,
  type Listing,
  type ShowingCloseReason,
  type ShowingStatus,
} from "@/lib/types";

export async function setTaskDone(taskId: number, done: boolean) {
  await requireAgent();
  const supabase = await createUserClient();
  await supabase.from("agent_tasks").update({ done }).eq("id", taskId);
  refresh();
}

/** Moves an open showing along: requested → scheduled → completed. */
export async function setShowingStatus(showingId: number, status: ShowingStatus) {
  // Server actions can be called with anything, so check the value too.
  // Declining and cancelling go through closeShowing, which needs a reason.
  if (!(["requested", "scheduled", "completed"] as string[]).includes(status)) return;
  await requireAgent();
  const supabase = await createUserClient();
  await supabase
    .from("showing_requests")
    .update({ status })
    .eq("id", showingId)
    .in("status", ["requested", "scheduled"]);
  refresh();
}

export type CloseShowingState = { error?: string; reasonError?: string; noteError?: string; done?: boolean };

/**
 * Denies a showing request (or cancels a scheduled one) with a reason, then
 * tells the buyer: a note from Marion in their folder, and an email when
 * email is set up. Marion's follow-up task for that showing is closed too.
 */
export async function closeShowing(
  showingId: number,
  _prev: CloseShowingState,
  formData: FormData,
): Promise<CloseShowingState> {
  const agent = await requireAgent();
  const reason = String(formData.get("reason") ?? "") as ShowingCloseReason;
  const note = String(formData.get("response_note") ?? "").trim();
  if (!SHOWING_CLOSE_REASONS.includes(reason)) return { reasonError: "Choose a reason." };
  if (note.length > 500) return { noteError: `Keep the message under 500 characters (this one is ${note.length}).` };

  const supabase = await createUserClient();
  const { data: showing } = await supabase
    .from("showing_requests")
    .select("id, user_id, listing_id, status, client:profiles(full_name, email), listing:listings(address, city, state, neighborhood)")
    .eq("id", showingId)
    .maybeSingle<{
      id: number;
      user_id: string;
      listing_id: number;
      status: ShowingStatus;
      client: { full_name: string | null; email: string } | null;
      listing: Pick<Listing, "address" | "city" | "state" | "neighborhood"> | null;
    }>();
  if (!showing) return { error: "That showing request no longer exists." };
  const status = closedStatus(showing.status);
  if (!status) return { error: "This showing is already finished, so it can't be denied or cancelled." };

  const { error } = await supabase
    .from("showing_requests")
    .update({
      status,
      close_reason: reason,
      response_note: note || null,
      responded_at: new Date().toISOString(),
    })
    .eq("id", showingId)
    .eq("status", showing.status); // unchanged since we read it
  if (error) return { error: `Couldn't update the showing: ${error.message}` };

  const place = showing.listing ? `${showing.listing.address}, ${homePlace(showing.listing, ", ")}` : "this home";
  const message = closeMessage(status, reason, place, note);
  await Promise.all([
    createNote(agent, showing.user_id, message),
    supabase
      .from("agent_tasks")
      .update({ done: true })
      .eq("client_id", showing.user_id)
      .eq("listing_id", showing.listing_id)
      .eq("kind", "showing_request")
      .eq("done", false),
    showing.client &&
      sendShowingClosedEmail(showing.client.email, showing.client.full_name, message, showing.listing_id),
  ]);

  refresh();
  return { done: true };
}

/** Lets Marion send today's batch now instead of waiting for the morning job. */
export async function runBatchNow(): Promise<BatchSummary> {
  await requireAgent();
  const summary = await runDailyBatch();
  refresh();
  return summary;
}
