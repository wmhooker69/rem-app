"use client";

import { useTransition } from "react";
import type { DeliveryStatus } from "@/lib/types";
import type { ShowingSummary } from "@/lib/homes";
import { OPEN_SHOWING, showingBadge } from "@/lib/showing-rules";
import { setDeliveryStatus } from "./actions";
import styles from "./dashboard.module.css";

type Props = {
  deliveryId: number;
  status: DeliveryStatus;
  /** The latest showing request for this home, if any. */
  showing: ShowingSummary | null;
};

/**
 * Favorite / Remove / Restore, used on cards and the detail page. Requesting a
 * showing now lives in My Cart (the folder); here we only show its status if one
 * exists.
 */
export function HomeActions({ deliveryId, status, showing }: Props) {
  const showingRequested = showing !== null;
  // Denied or cancelled by Marion (home sold, removed, or listing cancelled).
  const showingClosed = showing?.status === "declined" || showing?.status === "cancelled";
  const [pending, startTransition] = useTransition();

  const change = (next: DeliveryStatus) =>
    startTransition(() => setDeliveryStatus(deliveryId, next));

  return (
    <div aria-busy={pending}>
      <div className={styles.actions}>
        {status === "favorite" ? (
          <button className="btn btn-quiet" disabled={pending} onClick={() => change("new")}>
            ♥ In Cart
          </button>
        ) : status === "new" ? (
          <button className="btn btn-outline" disabled={pending} onClick={() => change("favorite")}>
            ♡ Move to Cart
          </button>
        ) : null}

        {status === "removed" ? (
          <button className="btn btn-outline" disabled={pending} onClick={() => change("new")}>
            Restore
          </button>
        ) : (
          <button className="btn btn-danger" disabled={pending} onClick={() => change("removed")}>
            Remove
          </button>
        )}

        {status !== "removed" && showingRequested && (
          <span className={showingClosed ? styles.showingClosed : styles.requested}>
            {OPEN_SHOWING.includes(showing.status) || showing.status === "completed" ? "✓ " : ""}
            {showingBadge(showing)}
          </span>
        )}
      </div>
    </div>
  );
}
