/**
 * One type per database entity, matching supabase/schema.sql.
 * Everything else (API responses, page data) is built from these with
 * Pick / Omit, so a column changes in one place.
 */

/** profiles.role */
export type Role = "client" | "agent";

export type Timeframe =
  | "1-3 months"
  | "3-6 months"
  | "6-12 months"
  | "12-24 months"
  | "12+ months";

export const TIMEFRAMES: { value: Timeframe; label: string }[] = [
  { value: "1-3 months", label: "1–3 months" },
  { value: "3-6 months", label: "3–6 months" },
  { value: "6-12 months", label: "6–12 months" },
  { value: "12-24 months", label: "12–24 months" },
  { value: "12+ months", label: "12+ months" },
];

/** search_criteria */
export type SearchCriteria = {
  user_id: string;
  state: string;
  cities: string[];
  neighborhoods: string[];
  min_sqft: number | null;
  max_sqft: number | null;
  min_bedrooms: number | null;
  max_bedrooms: number | null;
  min_bathrooms: number | null;
  max_bathrooms: number | null;
  min_price: number | null;
  max_price: number | null;
  min_lot_acres: number | null;
  max_lot_acres: number | null;
  timeframe: Timeframe;
  pushes_paused: boolean;
  updated_at: string;
};

export type ListingStatus = "active" | "pending" | "sold";

/**
 * listings. Marion's listings have every fact; a home a buyer added
 * themselves (added_by set) may leave out the ones they don't know yet.
 */
export type Listing = {
  id: number;
  status: ListingStatus;
  address: string;
  city: string;
  state: string;
  neighborhood: string | null;
  price: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sqft: number | null;
  lot_acres: number | null;
  year_built: number | null;
  description: string;
  photo_hue: number;
  listed_on: string;
  /** The buyer who added this home; null for Marion's listings. */
  added_by: string | null;
};

export type DeliveryStatus = "new" | "favorite" | "removed";
/** batch = sent by the daily batch; client = the buyer added it. */
export type DeliverySource = "batch" | "client";

/** deliveries, with the listing joined in */
export type Delivery = {
  id: number;
  listing_id: number;
  delivered_on: string;
  status: DeliveryStatus;
  source: DeliverySource;
  listing: Listing;
};

/** Contact details from profiles, as joined into agent views. */
export type Contact = { full_name: string | null; email: string; phone: string | null };

export const SHOWING_STATUSES = ["requested", "scheduled", "completed", "declined", "cancelled"] as const;
export type ShowingStatus = (typeof SHOWING_STATUSES)[number];

/** Why Marion denied or cancelled a showing. */
export const SHOWING_CLOSE_REASONS = ["home_removed", "home_sold", "listing_cancelled"] as const;
export type ShowingCloseReason = (typeof SHOWING_CLOSE_REASONS)[number];

/** showing_requests */
export type ShowingRequest = {
  id: number;
  user_id: string;
  listing_id: number;
  preferred_times: string;
  note: string | null;
  status: ShowingStatus;
  created_at: string;
  /** Set when Marion denies or cancels; shown to the buyer. */
  close_reason: ShowingCloseReason | null;
  /** Marion's optional message with a denial or cancellation. */
  response_note: string | null;
  responded_at: string | null;
};

export const TASK_KINDS = ["new_client", "criteria_updated", "showing_request", "pushes_paused", "client_note", "home_added"] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

/** agent_tasks */
export type AgentTask = {
  id: number;
  client_id: string;
  kind: TaskKind;
  title: string;
  due_on: string;
  done: boolean;
};

/** folder_notes */
export type Note = {
  id: number;
  client_id: string;
  author_id: string;
  author_name: string;
  author_role: Role;
  body: string;
  created_at: string;
  updated_at: string | null;
};

/** What a link preview may show about a listing (from listing_preview()). */
export type ListingPreview = Pick<
  Listing,
  "id" | "address" | "city" | "state" | "neighborhood" | "price" | "bedrooms" | "bathrooms" | "sqft" | "lot_acres" | "photo_hue"
>;

/** A search result from find_listings(): one of Marion's listings, and whether it's already in the buyer's homes. */
export type ListingMatch = ListingPreview & { in_my_homes: boolean };
