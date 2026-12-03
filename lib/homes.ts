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

export type HomeDetail = {
  listing: Delivery["listing"];
  /** The buyer's copy of this home; null when the agent is viewing. */
  delivery: { id: number; status: Delivery["status"]; delivered_on: string } | null;
  showing: { status: string; preferred_times: string; created_at: string } | null;
};

/**
 * One home for the detail page. Buyers may open only homes that were sent
 * to them; the agent may open any listing. Returns null when not allowed or
 * not found, so the page can show a 404.
 */
export async function getHomeDetail(
  viewer: { id: string; role: "client" | "agent" },
  listingId: number,
): Promise<HomeDetail | null> {
  if (!Number.isSafeInteger(listingId) || listingId <= 0) return null;
  const supabase = await createUserClient();

  const { data: listing, error } = await supabase
    .from("listings")
    .select("*")
    .eq("id", listingId)
    .maybeSingle<Delivery["listing"]>();
  if (error) throw new Error(`Couldn't load home ${listingId}: ${error.message}`);
  if (!listing) return null;
  if (viewer.role === "agent") return { listing, delivery: null, showing: null };

  const [{ data: delivery, error: deliveryError }, { data: showing }] = await Promise.all([
    supabase
      .from("deliveries")
      .select("id, status, delivered_on")
      .eq("user_id", viewer.id)
      .eq("listing_id", listingId)
      .maybeSingle<NonNullable<HomeDetail["delivery"]>>(),
    supabase
      .from("showing_requests")
      .select("status, preferred_times, created_at")
      .eq("user_id", viewer.id)
      .eq("listing_id", listingId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<NonNullable<HomeDetail["showing"]>>(),
  ]);
  if (deliveryError) throw new Error(`Couldn't load home ${listingId}: ${deliveryError.message}`);
  if (!delivery) return null;
  return { listing, delivery, showing };
}
