import { TIMEFRAMES, type SearchCriteria } from "./types";

const range = (lo: number | null, hi: number | null, fmt: (n: number) => string = String) =>
  lo == null && hi == null ? "Any" : lo == null ? `Up to ${fmt(hi!)}` : hi == null ? `${fmt(lo)}+` : `${fmt(lo)}–${fmt(hi)}`;

const money = (n: number) => `$${Math.round(n / 1000)}k`;

/** A client's search in plain words, for tables and folders. */
export function describeCriteria(c: SearchCriteria) {
  const places = [...c.neighborhoods, ...c.cities];
  return {
    timeframe: TIMEFRAMES.find((t) => t.value === c.timeframe)?.label ?? c.timeframe,
    area: `${places.length ? places.join(", ") + ", " : "Anywhere in "}${c.state}`,
    bedrooms: c.min_bedrooms != null ? `${c.min_bedrooms}+` : "Any",
    bathrooms: c.min_bathrooms != null ? `${c.min_bathrooms}+` : "Any",
    sqft: range(c.min_sqft, c.max_sqft, (n) => n.toLocaleString()),
    budget: range(c.min_price, c.max_price, money),
    land: range(c.min_lot_acres, c.max_lot_acres, (n) => `${n} ac`),
  };
}
