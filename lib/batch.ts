import "server-only";
import { createAdminClient } from "./supabase/server";
import { sendBatchEmail } from "./email";
import type { Listing } from "./types";

export const BATCH_SIZE = 5;

/**
 * Sends one client their next batch: picks up to 5 matching homes they
 * haven't seen, records them as delivered, and optionally emails them.
 * Returns the homes sent (empty if nothing new matches).
 */
export async function deliverBatch(
  userId: string,
  { email = true }: { email?: boolean } = {},
): Promise<Listing[]> {
  const admin = createAdminClient();

  const { data: homes, error } = await admin.rpc("next_matches", {
    p_user: userId,
    p_limit: BATCH_SIZE,
  });
  if (error) throw new Error(`Matching failed: ${error.message}`);
  if (!homes?.length) return [];

  const { error: insertError } = await admin
    .from("deliveries")
    .upsert(
      homes.map((h: Listing) => ({ user_id: userId, listing_id: h.id })),
      { onConflict: "user_id,listing_id", ignoreDuplicates: true },
    );
  if (insertError) throw new Error(`Saving batch failed: ${insertError.message}`);

  if (email) {
    const { data: profile } = await admin
      .from("profiles")
      .select("email, full_name")
      .eq("id", userId)
      .single();
    if (profile) await sendBatchEmail(profile.email, profile.full_name, homes);
  }
  return homes;
}

export type BatchSummary = {
  clients: number;
  sent: number;
  skippedAlreadyToday: number;
  noNewMatches: number;
  failed: number;
};

/**
 * The daily job: every client whose pushes are on gets one batch,
 * unless they already got one today.
 */
export async function runDailyBatch(): Promise<BatchSummary> {
  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: active, error } = await admin
    .from("search_criteria")
    .select("user_id")
    .eq("pushes_paused", false);
  if (error) throw new Error(error.message);

  const { data: doneToday } = await admin
    .from("deliveries")
    .select("user_id")
    .eq("delivered_on", today);
  const alreadyServed = new Set((doneToday ?? []).map((d) => d.user_id));

  const summary: BatchSummary = {
    clients: active?.length ?? 0,
    sent: 0,
    skippedAlreadyToday: 0,
    noNewMatches: 0,
    failed: 0,
  };

  for (const { user_id } of active ?? []) {
    if (alreadyServed.has(user_id)) {
      summary.skippedAlreadyToday++;
      continue;
    }
    try {
      const homes = await deliverBatch(user_id);
      if (homes.length) summary.sent++;
      else summary.noNewMatches++;
    } catch (err) {
      summary.failed++;
      console.error(`[daily batch] ${user_id}:`, err);
    }
  }
  return summary;
}
