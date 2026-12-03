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

export type Listing = {
  id: number;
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

export type Delivery = {
  id: number;
  listing_id: number;
  delivered_on: string;
  status: DeliveryStatus;
  listing: Listing;
};
