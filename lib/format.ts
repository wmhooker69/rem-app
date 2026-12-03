const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function formatPrice(n: number) {
  return usd.format(n);
}

type Facts = {
  price?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqft?: number | null;
  lot_acres?: number | null;
};

/** The price, or a plain note when a buyer-added home has none yet. */
export function priceOrNote(home: Facts) {
  return home.price == null ? "Price not added" : formatPrice(home.price);
}

/** "4 bd · 3 ba · 2,490 sq ft · 0.23 acres", skipping facts that aren't known. */
export function homeFacts(home: Facts, acres = "acres") {
  const parts = [
    home.bedrooms != null && `${home.bedrooms} bd`,
    home.bathrooms != null && `${Number(home.bathrooms)} ba`,
    home.sqft != null && `${home.sqft.toLocaleString("en-US")} sq ft`,
    home.lot_acres != null && `${Number(home.lot_acres)} ${acres}`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Details not added yet";
}

/** "Haymount · Fayetteville, NC", or just "Fayetteville, NC" with no neighborhood. */
export function homePlace(home: { neighborhood: string | null; city: string; state: string }, sep = " · ") {
  return [home.neighborhood, `${home.city}, ${home.state}`].filter(Boolean).join(sep);
}

/** "2026-12-03" → "Dec 3" (dates are stored without a time zone). */
export function formatDay(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
