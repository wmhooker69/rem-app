"use client";

import { useState } from "react";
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

type Props = HomesResponse;

/** Shows the server-rendered list; the tabs just filter it in the browser. */
export function HomeBoard({ homes, showingRequestedListingIds }: Props) {
  const [tab, setTab] = useState<DeliveryStatus>("new");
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
                  />
                ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
