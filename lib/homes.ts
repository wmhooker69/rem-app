import "server-only";
import { createUserClient } from "./supabase/server";
import type { Delivery } from "./types";

export type HomesResponse = {
  homes: Delivery[];
  showingRequestedListingIds: number[];
};

/** Every home sent to this buyer (newest batch first), plus which have showing requests. */
export async function getHomesFor(userId: string): Promise<HomesResponse> {
  const supabase = await createUserClient();
  const [deliveries, showings] = await Promise.all([
    supabase
      .from("deliveries")
      .select("id, listing_id, delivered_on, status, listing:listings(*)")
      .eq("user_id", userId)
      .order("delivered_on", { ascending: false })
      .order("id")
      .returns<Delivery[]>(),
    supabase.from("showing_requests").select("listing_id").eq("user_id", userId),
  ]);
  if (deliveries.error) throw new Error(deliveries.error.message);

  return {
    homes: deliveries.data ?? [],
    showingRequestedListingIds: [...new Set((showings.data ?? []).map((s) => s.listing_id))],
  };
}
