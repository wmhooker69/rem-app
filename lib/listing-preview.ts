import "server-only";
import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { ListingPreview } from "./types";

/**
 * Public facts about one active listing, for link previews (page title,
 * OpenGraph tags and image). Works without a login, because previewers
 * like iMessage and Slack aren't logged in. Returns null if the listing
 * is missing or not active, or if the database can't be reached.
 */
export async function getListingPreview(listingId: number): Promise<ListingPreview | null> {
  if (!Number.isSafeInteger(listingId) || listingId <= 0) return null;
  try {
    return await fetchPreview(listingId);
  } catch (error) {
    console.error(`[listing preview ${listingId}]`, error instanceof Error ? error.message : error);
    return null;
  }
}

/** Cached for an hour. Errors throw, so a failure is never cached. */
async function fetchPreview(listingId: number): Promise<ListingPreview | null> {
  "use cache";
  cacheLife("hours");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  // No cookies: this reads as a logged-out visitor, like the previewer.
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase
    .rpc("listing_preview", { p_listing_id: listingId })
    .maybeSingle<ListingPreview>();
  if (error) throw new Error(error.message);
  if (!data) return null;

  // Postgres numeric columns can arrive as strings.
  const num = (v: number | null) => (v == null ? null : Number(v));
  return {
    ...data,
    price: num(data.price),
    bathrooms: num(data.bathrooms),
    lot_acres: num(data.lot_acres),
  };
}
