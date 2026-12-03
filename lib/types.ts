/**
 * One type per database entity, matching supabase/schema.sql.
 * Everything else (API responses, page data) is built from these with
 * Pick / Omit, so a column changes in one place.
 */

/** profiles.role */
export type Role = "client" | "agent";

export type Timeframe =
  | "asap"
  | "1-3 months"
  | "3-6 months"
  | "6-12 months"
  | "12+ months";

export const TIMEFRAMES: { value: Timeframe; label: string }[] = [
  { value: "asap", label: "As soon as possible" },
  { value: "1-3 months", label: "1–3 months" },
  { value: "3-6 months", label: "3–6 months" },
  { value: "6-12 months", label: "6–12 months" },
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
  min_bathrooms: number | null;
  min_price: number | null;
  max_price: number | null;
  min_lot_acres: number | null;
  max_lot_acres: number | null;
  timeframe: Timeframe;
  pushes_paused: boolean;
  updated_at: string;
};

export type ListingStatus = "active" | "pending" | "sold";

/** listings */
export type Listing = {
  id: number;
  status: ListingStatus;
  address: string;
  city: string;
  state: string;
  neighborhood: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  lot_acres: number;
  year_built: number;
  description: string;
  photo_hue: number;
  listed_on: string;
};

export type DeliveryStatus = "new" | "favorite" | "removed";

/** deliveries, with the listing joined in */
export type Delivery = {
  id: number;
  listing_id: number;
  delivered_on: string;
  status: DeliveryStatus;
  listing: Listing;
};

/** Contact details from profiles, as joined into agent views. */
export type Contact = { full_name: string | null; email: string; phone: string | null };

export const SHOWING_STATUSES = ["requested", "scheduled", "completed", "cancelled"] as const;
export type ShowingStatus = (typeof SHOWING_STATUSES)[number];

/** showing_requests */
export type ShowingRequest = {
  id: number;
  user_id: string;
  listing_id: number;
  preferred_times: string;
  note: string | null;
  status: ShowingStatus;
  created_at: string;
};

export const TASK_KINDS = ["new_client", "criteria_updated", "showing_request", "pushes_paused", "client_note"] as const;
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
