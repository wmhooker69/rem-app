"use server";

import { refresh } from "next/cache";
import { requireAgent } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import { runDailyBatch, type BatchSummary } from "@/lib/batch";
import { SHOWING_STATUSES, type ShowingStatus } from "@/lib/types";

export async function setTaskDone(taskId: number, done: boolean) {
  await requireAgent();
  const supabase = await createUserClient();
  await supabase.from("agent_tasks").update({ done }).eq("id", taskId);
  refresh();
}

export async function setShowingStatus(showingId: number, status: ShowingStatus) {
  // Server actions can be called with anything, so check the value too.
  if (!SHOWING_STATUSES.includes(status)) return;
  await requireAgent();
  const supabase = await createUserClient();
  await supabase.from("showing_requests").update({ status }).eq("id", showingId);
  refresh();
}

/** Lets Marion send today's batch now instead of waiting for the morning job. */
export async function runBatchNow(): Promise<BatchSummary> {
  await requireAgent();
  const summary = await runDailyBatch();
  refresh();
  return summary;
}
