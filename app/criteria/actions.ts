"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import { deliverBatch } from "@/lib/batch";
import { isoDay } from "@/lib/dates";
import { TIMEFRAMES, type TaskKind, type Timeframe } from "@/lib/types";
import { SEARCHABLE_STATE_CODES } from "@/lib/states";

export type CriteriaField =
  | "state" | "timeframe"
  | "min_sqft" | "max_sqft"
  | "min_bedrooms" | "max_bedrooms" | "min_bathrooms" | "max_bathrooms"
  | "min_price" | "max_price" | "min_lot_acres" | "max_lot_acres";

export type CriteriaState = {
  /** A problem with the whole save (e.g. the database). */
  error?: string;
  /** One message per field, shown under that field. */
  fieldErrors?: Partial<Record<CriteriaField, string>>;
  /** What the buyer typed, so a failed save doesn't wipe the form. */
  values?: Record<string, string>;
};

/** "lancaster,  LITITZ" → ["Lancaster", "Lititz"] */
function toList(values: FormDataEntryValue[]): string[] {
  const words = values
    .flatMap((v) => String(v).split(","))
    .map((v) => v.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .map((v) => v.replace(/\b\w/g, (c) => c.toUpperCase()));
  return [...new Set(words)];
}

/** Empty box → null; otherwise a number (commas and $ allowed). */
function toNumber(value: FormDataEntryValue | null): number | null {
  const cleaned = String(value ?? "").replace(/[$,\s]/g, "");
  if (cleaned === "") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}

export async function saveCriteria(
  _prev: CriteriaState,
  formData: FormData,
): Promise<CriteriaState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const state = String(formData.get("state") ?? "").trim().toUpperCase();
  const timeframe = String(formData.get("timeframe") ?? "") as Timeframe;
  const numbers = {
    min_sqft: toNumber(formData.get("min_sqft")),
    max_sqft: toNumber(formData.get("max_sqft")),
    min_bedrooms: toNumber(formData.get("min_bedrooms")),
    max_bedrooms: toNumber(formData.get("max_bedrooms")),
    min_bathrooms: toNumber(formData.get("min_bathrooms")),
    max_bathrooms: toNumber(formData.get("max_bathrooms")),
    min_price: toNumber(formData.get("min_price")),
    max_price: toNumber(formData.get("max_price")),
    min_lot_acres: toNumber(formData.get("min_lot_acres")),
    max_lot_acres: toNumber(formData.get("max_lot_acres")),
  };

  // ---- Check each answer and say, beside the field, what to fix ----
  const fieldErrors: CriteriaState["fieldErrors"] = {};
  if (!SEARCHABLE_STATE_CODES.has(state)) fieldErrors.state = "Marion lists homes in North Carolina.";
  if (!TIMEFRAMES.some((t) => t.value === timeframe)) fieldErrors.timeframe = "Pick when you plan to buy.";
  for (const [field, value] of Object.entries(numbers) as [keyof typeof numbers, number | null][]) {
    if (Number.isNaN(value)) fieldErrors[field] = "Use a number, like 1,500 (no letters or minus signs).";
  }
  const pairs: [keyof typeof numbers, keyof typeof numbers][] = [
    ["min_sqft", "max_sqft"],
    ["min_bedrooms", "max_bedrooms"],
    ["min_bathrooms", "max_bathrooms"],
    ["min_price", "max_price"],
    ["min_lot_acres", "max_lot_acres"],
  ];
  for (const [lo, hi] of pairs) {
    const a = numbers[lo];
    const b = numbers[hi];
    if (a != null && b != null && !Number.isNaN(a) && !Number.isNaN(b) && a > b) {
      fieldErrors[hi] = `Must be at least the minimum (${a.toLocaleString()}).`;
    }
  }
  if (Object.keys(fieldErrors).length) {
    const values: Record<string, string> = {};
    for (const key of ["timeframe", ...Object.keys(numbers)]) values[key] = String(formData.get(key) ?? "");
    return { fieldErrors, values };
  }

  const supabase = await createUserClient();
  const { data: existing } = await supabase
    .from("search_criteria")
    .select("pushes_paused")
    .eq("user_id", user.id)
    .maybeSingle();
  const isNew = !existing;

  const { error } = await supabase.from("search_criteria").upsert({
    user_id: user.id,
    state,
    cities: toList(formData.getAll("cities")),
    neighborhoods: toList(formData.getAll("neighborhoods")),
    ...numbers,
    timeframe,
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: "Couldn't save your search. Please try again." };

  // ---- Give Marion a follow-up task ----
  const name = user.fullName ?? user.email;
  if (isNew) {
    await supabase.from("agent_tasks").insert({
      client_id: user.id,
      kind: "new_client" satisfies TaskKind,
      title: `Welcome call: ${name} (buying ${TIMEFRAMES.find((t) => t.value === timeframe)?.label.toLowerCase()})`,
      due_on: isoDay(1),
    });
    // First batch right away, so the dashboard isn't empty on day one.
    await deliverBatch(user.id);
  } else {
    await supabase.from("agent_tasks").insert({
      client_id: user.id,
      kind: "criteria_updated" satisfies TaskKind,
      title: `Review updated search: ${name}`,
      due_on: isoDay(1),
    });
    // New search, new homes: send a batch now unless they already got one
    // today or have paused their daily homes.
    if (!existing.pushes_paused) {
      const { count } = await supabase
        .from("deliveries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("delivered_on", isoDay());
      if (!count) await deliverBatch(user.id);
    }
  }

  redirect("/dashboard");
}
