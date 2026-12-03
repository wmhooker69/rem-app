"use client";

import { useCallback, useEffect, useState } from "react";
import type { DeliveryStatus } from "@/lib/types";
import type { HomesResponse } from "@/lib/homes";
import { formatDay } from "@/lib/format";
import { HomeCard } from "./HomeCard";
import styles from "./dashboard.module.css";

const TABS: { status: DeliveryStatus; label: string }[] = [
  { status: "new", label: "New" },
  { status: "favorite", label: "Favorites" },
  { status: "removed", label: "Removed" },
];

const EMPTY: Record<DeliveryStatus, string> = {
  new: "No new homes right now. Your next batch arrives tomorrow morning.",
  favorite: "Tap ♡ Favorite on a home to keep it here.",
  removed: "Homes you remove go here, in case you change your mind.",
};

type Load =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; data: HomesResponse };

/** Asks the API for this buyer's homes. */
async function fetchHomes(): Promise<Load> {
  try {
    const res = await fetch("/api/homes", { cache: "no-store" });
    const body = await res.json();
    if (!res.ok) return { state: "error", message: body.error ?? "Couldn't load your homes." };
    return { state: "ready", data: body as HomesResponse };
  } catch {
    return { state: "error", message: "Couldn't reach the server. Check your connection and try again." };
  }
}

export function HomeBoard() {
  const [tab, setTab] = useState<DeliveryStatus>("new");
  const [load, setLoad] = useState<Load>({ state: "loading" });

  // Re-reads the list from GET /api/homes (on first load and after every change).
  const reload = useCallback(async () => setLoad(await fetchHomes()), []);

  useEffect(() => {
    let active = true;
    fetchHomes().then((result) => active && setLoad(result));
    return () => {
      active = false;
    };
  }, []);

  if (load.state === "loading") {
    return <p className={`muted ${styles.board}`} aria-live="polite">Loading your homes…</p>;
  }
  if (load.state === "error") {
    return (
      <div className={`notice ${styles.board}`} role="alert">
        <p>{load.message}</p>
        <button className="btn" onClick={() => { setLoad({ state: "loading" }); reload(); }}>
          Try again
        </button>
      </div>
    );
  }

  const { homes, showingRequestedListingIds } = load.data;
  const shown = homes.filter((d) => d.status === tab);

  // Group by the day each batch arrived, newest first.
  const days = [...new Set(shown.map((d) => d.delivered_on))];

  return (
    <section className={styles.board}>
      <div className={styles.tabs} role="tablist" aria-label="Your homes">
        {TABS.map((t) => {
          const count = homes.filter((d) => d.status === t.status).length;
          return (
            <button
              key={t.status}
              role="tab"
              aria-selected={tab === t.status}
              className={tab === t.status ? styles.tabActive : styles.tab}
              onClick={() => setTab(t.status)}
            >
              {t.label} <span className={styles.count}>{count}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {shown.length === 0 && <p className="muted">{EMPTY[tab]}</p>}
        {days.map((day, i) => (
          <div key={day} className={styles.day}>
            {tab === "new" && (
              <h2 className={styles.dayTitle}>
                {i === 0 ? "Latest batch" : "Earlier"} · {formatDay(day)}
              </h2>
            )}
            <ul className={styles.grid}>
              {shown
                .filter((d) => d.delivered_on === day)
                .map((d) => (
                  <HomeCard
                    key={d.id}
                    delivery={d}
                    showingRequested={showingRequestedListingIds.includes(d.listing_id)}
                    onChanged={reload}
                  />
                ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
