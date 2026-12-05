"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import { isoDay } from "@/lib/dates";
import { SEARCHABLE_STATE_CODES } from "@/lib/states";
import type { TaskKind } from "@/lib/types";

async function signedInBuyer() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "agent") redirect("/agent");
  return { user, supabase: await createUserClient() };
}

/** Adds one of Marion's listings to the buyer's homes, tells Marion, and opens it. */
export async function addListing(listingId: number): Promise<{ error?: string }> {
  const { user, supabase } = await signedInBuyer();
  const { data: alreadyHad, error } = await supabase.rpc("add_listing_to_my_homes", {
    p_listing_id: listingId,
  });
  if (error) return { error: "Couldn't add that home. It may have just sold; please search again." };

  if (!alreadyHad) {
    const { data: home } = await supabase
      .from("listings")
      .select("address, city")
      .eq("id", listingId)
      .single();
    await supabase.from("agent_tasks").insert({
      client_id: user.id,
      listing_id: listingId,
      kind: "home_added" satisfies TaskKind,
      title: `${user.fullName ?? user.email} added ${home?.address}, ${home?.city} from your listings`,
      due_on: isoDay(1),
    });
  }
  redirect(`/homes/${listingId}`);
}

export type OwnHomeField =
  | "address" | "city" | "state" | "neighborhood"
  | "price" | "bedrooms" | "bathrooms" | "sqft" | "lot_acres" | "note";

export type OwnHomeState = {
  error?: string;
  fieldErrors?: Partial<Record<OwnHomeField, string>>;
  values?: Partial<Record<OwnHomeField, string>>;
};

/**
 * Reads an optional number typed by a person ("$350,000", "2.5", "").
 * Returns null when blank, or an error message when it isn't a usable number.
 */
function optionalNumber(
  raw: string,
  { min, max, whole, example, required }: { min: number; max: number; whole?: boolean; example: string; required?: string },
): { value: number | null; error?: string } {
  const cleaned = raw.replace(/[$,\s]/g, "");
  if (!cleaned) return required ? { value: null, error: required } : { value: null };
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return { value: null, error: `Use a number, like ${example}.` };
  const n = Number(cleaned);
  if (whole && !Number.isInteger(n)) return { value: null, error: `Use a whole number, like ${example}.` };
  if (n < min || n > max) {
    return { value: null, error: `Use a number from ${min.toLocaleString("en-US")} to ${max.toLocaleString("en-US")}.` };
  }
  return { value: n };
}

/** Adds a home that isn't in Marion's listings. Only address, city and state are required. */
export async function addOwnHome(_prev: OwnHomeState, formData: FormData): Promise<OwnHomeState> {
  const { user, supabase } = await signedInBuyer();
  const get = (f: OwnHomeField) => String(formData.get(f) ?? "").trim();
  const values = Object.fromEntries(
    (["address", "city", "state", "neighborhood", "price", "bedrooms", "bathrooms", "sqft", "lot_acres", "note"] as const)
      .map((f) => [f, get(f)]),
  ) as Record<OwnHomeField, string>;

  const fieldErrors: OwnHomeState["fieldErrors"] = {};
  if (!values.address) fieldErrors.address = "Please add the street address.";
  else if (!/\d/.test(values.address) || !/[a-z]/i.test(values.address))
    fieldErrors.address = "Use the street address with its number, like 123 Main St.";
  else if (values.address.length > 120) fieldErrors.address = "Keep the address under 120 characters.";
  if (!values.city) fieldErrors.city = "Please add the city or town.";
  else if (values.city.length > 60) fieldErrors.city = "Keep the city under 60 characters.";
  if (!SEARCHABLE_STATE_CODES.has(values.state)) fieldErrors.state = "Marion lists homes in North Carolina.";
  if (values.neighborhood.length > 60) fieldErrors.neighborhood = "Keep the neighborhood under 60 characters.";
  if (values.note.length > 1000) fieldErrors.note = `Notes can be up to 1,000 characters (this one is ${values.note.length.toLocaleString("en-US")}).`;

  const price = optionalNumber(values.price, { min: 1000, max: 100_000_000, whole: true, example: "350,000", required: "Please add the price." });
  const bedrooms = optionalNumber(values.bedrooms, { min: 0, max: 50, whole: true, example: "3", required: "Please add the number of bedrooms." });
  const bathrooms = optionalNumber(values.bathrooms, { min: 0, max: 50, example: "2.5", required: "Please add the number of bathrooms." });
  const sqft = optionalNumber(values.sqft, { min: 100, max: 100_000, whole: true, example: "1,800" });
  const acres = optionalNumber(values.lot_acres, { min: 0, max: 10_000, example: "0.25" });
  for (const [field, r] of [["price", price], ["bedrooms", bedrooms], ["bathrooms", bathrooms], ["sqft", sqft], ["lot_acres", acres]] as const) {
    if (r.error) fieldErrors[field] = r.error;
  }
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const { data: listingId, error } = await supabase.rpc("add_my_own_home", {
    p_address: values.address,
    p_city: values.city,
    p_state: values.state,
    p_neighborhood: values.neighborhood || null,
    p_price: price.value,
    p_bedrooms: bedrooms.value,
    p_bathrooms: bathrooms.value,
    p_sqft: sqft.value,
    p_lot_acres: acres.value,
    p_note: values.note || null,
  });
  if (error || typeof listingId !== "number") {
    return { error: "Couldn't add this home just now. Please try again.", values };
  }

  await supabase.from("agent_tasks").insert({
    client_id: user.id,
    listing_id: listingId,
    kind: "home_added" satisfies TaskKind,
    title: `Look into ${values.address}, ${values.city}: ${user.fullName ?? user.email} added this home themselves`,
    due_on: isoDay(0),
  });
  redirect(`/homes/${listingId}`);
}
