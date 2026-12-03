import "server-only";
import { createUserClient } from "./supabase/server";
import { TIMEFRAMES, type SearchCriteria } from "./types";

export type ClientRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  joined: string;
  timeframe: string;
  area: string;
  bedrooms: string;
  bathrooms: string;
  sqft: string;
  budget: string;
  land: string;
  pushes: "On" | "Paused" | "No search yet";
  sent: number;
  favorites: number;
  removed: number;
  showings: number;
  openTasks: number;
};

const range = (lo: number | null, hi: number | null, fmt: (n: number) => string = String) =>
  lo == null && hi == null ? "Any" : lo == null ? `Up to ${fmt(hi!)}` : hi == null ? `${fmt(lo)}+` : `${fmt(lo)}–${fmt(hi)}`;

const money = (n: number) => `$${Math.round(n / 1000)}k`;

/**
 * One row per client: who they are, what they want, and how they're engaging.
 * Uses the agent's own login, so Row Level Security still applies.
 */
export async function getClientRows(): Promise<ClientRow[]> {
  const supabase = await createUserClient();
  const [profiles, criteria, deliveries, showings, tasks] = await Promise.all([
    supabase.from("profiles").select("id, email, full_name, phone, created_at").eq("role", "client").order("created_at", { ascending: false }),
    supabase.from("search_criteria").select("*"),
    supabase.from("deliveries").select("user_id, status"),
    supabase.from("showing_requests").select("user_id"),
    supabase.from("agent_tasks").select("client_id").eq("done", false),
  ]);

  const byUser = new Map<string, SearchCriteria>(
    (criteria.data ?? []).map((c) => [c.user_id, c as SearchCriteria]),
  );
  const tally = <T,>(rows: T[] | null, key: (r: T) => string) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
    return m;
  };
  const sent = tally(deliveries.data, (d) => d.user_id);
  const favs = tally(deliveries.data?.filter((d) => d.status === "favorite") ?? [], (d) => d.user_id);
  const removed = tally(deliveries.data?.filter((d) => d.status === "removed") ?? [], (d) => d.user_id);
  const shows = tally(showings.data, (s) => s.user_id);
  const open = tally(tasks.data, (t) => t.client_id);

  return (profiles.data ?? []).map((p) => {
    const c = byUser.get(p.id);
    const places = c ? [...c.neighborhoods, ...c.cities] : [];
    return {
      id: p.id,
      name: p.full_name ?? "",
      email: p.email,
      phone: p.phone ?? "",
      joined: p.created_at.slice(0, 10),
      timeframe: c ? (TIMEFRAMES.find((t) => t.value === c.timeframe)?.label ?? c.timeframe) : "",
      area: c ? `${places.length ? places.join(", ") + ", " : "Anywhere in "}${c.state}` : "",
      bedrooms: c?.min_bedrooms != null ? `${c.min_bedrooms}+` : c ? "Any" : "",
      bathrooms: c?.min_bathrooms != null ? `${c.min_bathrooms}+` : c ? "Any" : "",
      sqft: c ? range(c.min_sqft, c.max_sqft, (n) => n.toLocaleString()) : "",
      budget: c ? range(c.min_price, c.max_price, money) : "",
      land: c ? range(c.min_lot_acres, c.max_lot_acres, (n) => `${n} ac`) : "",
      pushes: !c ? "No search yet" : c.pushes_paused ? "Paused" : "On",
      sent: sent.get(p.id) ?? 0,
      favorites: favs.get(p.id) ?? 0,
      removed: removed.get(p.id) ?? 0,
      showings: shows.get(p.id) ?? 0,
      openTasks: open.get(p.id) ?? 0,
    };
  });
}

export type Task = {
  id: number;
  kind: string;
  title: string;
  due_on: string;
  done: boolean;
  client: { full_name: string | null; email: string; phone: string | null } | null;
};

export async function getTasks() {
  const supabase = await createUserClient();
  const [open, done] = await Promise.all([
    supabase
      .from("agent_tasks")
      .select("id, kind, title, due_on, done, client:profiles(full_name, email, phone)")
      .eq("done", false)
      .order("due_on")
      .order("id")
      .returns<Task[]>(),
    supabase
      .from("agent_tasks")
      .select("id, kind, title, due_on, done, client:profiles(full_name, email, phone)")
      .eq("done", true)
      .order("created_at", { ascending: false })
      .limit(10)
      .returns<Task[]>(),
  ]);
  return { open: open.data ?? [], recentlyDone: done.data ?? [] };
}

export type Showing = {
  id: number;
  preferred_times: string;
  note: string | null;
  status: string;
  created_at: string;
  client: { full_name: string | null; email: string; phone: string | null } | null;
  listing: { address: string; city: string; price: number } | null;
};

export async function getShowings() {
  const supabase = await createUserClient();
  const { data } = await supabase
    .from("showing_requests")
    .select("id, preferred_times, note, status, created_at, client:profiles(full_name, email, phone), listing:listings(address, city, price)")
    .order("created_at", { ascending: false })
    .returns<Showing[]>();
  return data ?? [];
}
