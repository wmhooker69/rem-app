import "server-only";
import { createUserClient } from "./supabase/server";
import type { Delivery, Listing, ShowingRequest } from "./types";
import type { CurrentUser } from "./auth";

/** The latest showing request for a home, as the buyer sees it. */
export type ShowingSummary = Pick<ShowingRequest, "status" | "close_reason">;

export type HomesResponse = {
  homes: Delivery[];
  /** Latest showing per listing id, for homes the buyer asked to see. */
  showings: Record<number, ShowingSummary>;
};

/** Every home sent to this buyer (newest batch first), plus the latest showing for each. */
export async function getHomesFor(userId: string): Promise<HomesResponse> {
  const supabase = await createUserClient();
  const [deliveries, showings] = await Promise.all([
    supabase
      .from("deliveries")
      .select("id, listing_id, delivered_on, status, source, listing:listings(*)")
      .eq("user_id", userId)
      .order("delivered_on", { ascending: false })
      .order("id")
      .returns<Delivery[]>(),
    supabase
      .from("showing_requests")
      .select("listing_id, status, close_reason")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .returns<(ShowingSummary & { listing_id: number })[]>(),
  ]);
  if (deliveries.error) throw new Error(deliveries.error.message);

  // Oldest first, so each home ends up with its newest request.
  const latest: HomesResponse["showings"] = {};
  for (const { listing_id, ...s } of showings.data ?? []) latest[listing_id] = s;
  return { homes: deliveries.data ?? [], showings: latest };
}

export type HomeDetail = {
  listing: Listing;
  /** The buyer's copy of this home; null when the agent is viewing. */
  delivery: Pick<Delivery, "id" | "status" | "delivered_on" | "source"> | null;
  showing: Pick<ShowingRequest, "status" | "preferred_times" | "created_at" | "close_reason" | "response_note"> | null;
};

/**
 * One home for the detail page. Buyers may open only homes that were sent
 * to them; the agent may open any listing. Returns null when not allowed or
 * not found, so the page can show a 404.
 */
export async function getHomeDetail(
  viewer: Pick<CurrentUser, "id" | "role">,
  listingId: number,
): Promise<HomeDetail | null> {
  if (!Number.isSafeInteger(listingId) || listingId <= 0) return null;
  const supabase = await createUserClient();

  const { data: listing, error } = await supabase
    .from("listings")
    .select("*")
    .eq("id", listingId)
    .maybeSingle<Listing>();
  if (error) throw new Error(`Couldn't load home ${listingId}: ${error.message}`);
  if (!listing) return null;
  if (viewer.role === "agent") return { listing, delivery: null, showing: null };

  const [{ data: delivery, error: deliveryError }, { data: showing }] = await Promise.all([
    supabase
      .from("deliveries")
      .select("id, status, delivered_on, source")
      .eq("user_id", viewer.id)
      .eq("listing_id", listingId)
      .maybeSingle<NonNullable<HomeDetail["delivery"]>>(),
    supabase
      .from("showing_requests")
      .select("status, preferred_times, created_at, close_reason, response_note")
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
