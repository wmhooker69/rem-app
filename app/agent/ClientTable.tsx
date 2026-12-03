"use client";

import { useState } from "react";
import Link from "next/link";
import type { ClientRow } from "@/lib/agent-data";
import styles from "./agent.module.css";

const COLUMNS: { key: keyof ClientRow; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "phone", label: "Phone" },
  { key: "timeframe", label: "Timeframe" },
  { key: "area", label: "Area" },
  { key: "bedrooms", label: "Beds" },
  { key: "bathrooms", label: "Baths" },
  { key: "sqft", label: "Sq ft" },
  { key: "budget", label: "Budget" },
  { key: "land", label: "Land" },
  { key: "pushes", label: "Daily homes" },
  { key: "sent", label: "Sent" },
  { key: "favorites", label: "Favs" },
  { key: "showings", label: "Showings" },
  { key: "openTasks", label: "Open tasks" },
  { key: "joined", label: "Joined" },
];

// Sort timeframes by urgency rather than alphabetically.
const URGENCY = ["As soon as possible", "1–3 months", "3–6 months", "6–12 months", "12+ months", ""];

export function ClientTable({ rows }: { rows: ClientRow[] }) {
  const [sortKey, setSortKey] = useState<keyof ClientRow>("joined");
  const [asc, setAsc] = useState(false);

  if (rows.length === 0) return <p className="muted">No clients have signed up yet.</p>;

  const sorted = [...rows].sort((a, b) => {
    const x = sortKey === "timeframe" ? URGENCY.indexOf(a.timeframe) : a[sortKey];
    const y = sortKey === "timeframe" ? URGENCY.indexOf(b.timeframe) : b[sortKey];
    const result = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return asc ? result : -result;
  });

  function sortBy(key: keyof ClientRow) {
    if (key === sortKey) setAsc(!asc);
    else {
      setSortKey(key);
      setAsc(true);
    }
  }

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th key={c.key} aria-sort={sortKey === c.key ? (asc ? "ascending" : "descending") : "none"}>
                <button className={styles.sort} onClick={() => sortBy(c.key)}>
                  {c.label}
                  <span aria-hidden>{sortKey === c.key ? (asc ? " ▲" : " ▼") : ""}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.id}>
              {COLUMNS.map((c) => (
                <td key={c.key}>
                  {c.key === "name" ? (
                    <>
                      <Link href={`/folder/${r.id}`}><strong>{r.name || "—"}</strong></Link>
                      <br />
                      <a className="small muted" href={`mailto:${r.email}`}>{r.email}</a>
                    </>
                  ) : c.key === "pushes" ? (
                    <span className={r.pushes === "On" ? styles.on : styles.off}>{r.pushes}</span>
                  ) : (
                    r[c.key]
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
