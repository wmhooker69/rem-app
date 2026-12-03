"use client";

import { useTransition } from "react";
import Link from "next/link";
import type { Showing } from "@/lib/agent-data";
import { SHOWING_STATUSES, type ShowingStatus } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { setShowingStatus } from "./actions";
import styles from "./agent.module.css";


export function ShowingTable({ showings }: { showings: Showing[] }) {
  if (showings.length === 0) return <p className="muted">No showing requests yet.</p>;
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Client</th>
            <th>Home</th>
            <th>Preferred times</th>
            <th>Note</th>
            <th>Requested</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {showings.map((s) => (
            <ShowingRow key={s.id} showing={s} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ShowingRow({ showing: s }: { showing: Showing }) {
  const [pending, startTransition] = useTransition();
  return (
    <tr aria-busy={pending}>
      <td>
        <Link href={`/folder/${s.user_id}`}>{s.client?.full_name ?? s.client?.email}</Link>
        <br />
        <span className="small muted">{s.client?.phone ?? s.client?.email}</span>
      </td>
      <td>
        {s.listing?.address}, {s.listing?.city}
        <br />
        <span className="small muted">{s.listing && formatPrice(s.listing.price)}</span>
      </td>
      <td>{s.preferred_times}</td>
      <td>{s.note}</td>
      <td className="small">{s.created_at.slice(0, 10)}</td>
      <td>
        <select
          aria-label="Showing status"
          value={s.status}
          disabled={pending}
          onChange={(e) => startTransition(() => setShowingStatus(s.id, e.target.value as ShowingStatus))}
        >
          {SHOWING_STATUSES.map((st) => (
            <option key={st} value={st}>{st[0].toUpperCase() + st.slice(1)}</option>
          ))}
        </select>
      </td>
    </tr>
  );
}
