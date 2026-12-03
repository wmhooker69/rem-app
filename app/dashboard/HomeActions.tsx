"use client";

import { useActionState, useState, useTransition } from "react";
import type { DeliveryStatus } from "@/lib/types";
import type { ShowingSummary } from "@/lib/homes";
import { OPEN_SHOWING, showingBadge } from "@/lib/showing-rules";
import { requestShowing, setDeliveryStatus, type ShowingState } from "./actions";
import styles from "./dashboard.module.css";

type Props = {
  deliveryId: number;
  listingId: number;
  address: string;
  status: DeliveryStatus;
  /** The latest showing request for this home, if any. */
  showing: ShowingSummary | null;
};

/** Favorite / Remove / Restore / Request showing, used on cards and the detail page. */
export function HomeActions({ deliveryId, listingId, address, status, showing }: Props) {
  const showingRequested = showing !== null;
  // Denied or cancelled by Marion (home sold, removed, or listing cancelled).
  const showingClosed = showing?.status === "declined" || showing?.status === "cancelled";
  const [pending, startTransition] = useTransition();
  const [asking, setAsking] = useState(false);

  const change = (next: DeliveryStatus) =>
    startTransition(() => setDeliveryStatus(deliveryId, next));

  return (
    <div aria-busy={pending}>
      <div className={styles.actions}>
        {status === "favorite" ? (
          <button className="btn btn-quiet" disabled={pending} onClick={() => change("new")}>
            ♥ Favorited
          </button>
        ) : status === "new" ? (
          <button className="btn btn-outline" disabled={pending} onClick={() => change("favorite")}>
            ♡ Favorite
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

        {status !== "removed" &&
          (showingRequested ? (
            <span className={showingClosed ? styles.showingClosed : styles.requested}>
              {OPEN_SHOWING.includes(showing.status) || showing.status === "completed" ? "✓ " : ""}
              {showingBadge(showing)}
            </span>
          ) : (
            !asking && (
              <button className="btn" onClick={() => setAsking(true)}>
                Request showing
              </button>
            )
          ))}
      </div>

      {asking && !showingRequested && (
        <ShowingForm
          deliveryId={deliveryId}
          listingId={listingId}
          address={address}
          onCancel={() => setAsking(false)}
        />
      )}
    </div>
  );
}

type ShowingFormProps = { deliveryId: number; listingId: number; address: string; onCancel: () => void };

function ShowingForm({ deliveryId, listingId, address, onCancel }: ShowingFormProps) {
  const action = requestShowing.bind(null, deliveryId, listingId, address);
  const [state, formAction, pending] = useActionState<ShowingState, FormData>(action, {});
  const idBase = `showing-${deliveryId}`;

  return (
    <form action={formAction} className={styles.showing}>
      <div className="field">
        <label htmlFor={`${idBase}-times`}>When could you see it?</label>
        <input id={`${idBase}-times`} name="preferred_times" placeholder="e.g. Sat morning, weekdays after 5" required />
      </div>
      <div className="field">
        <label htmlFor={`${idBase}-note`}>Note for Marion <span className="muted">(optional)</span></label>
        <textarea id={`${idBase}-note`} name="note" rows={2} />
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className={styles.actions}>
        <button className="btn" disabled={pending}>{pending ? "Sending…" : "Send request"}</button>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
