"use client";

import { useActionState, useState, useTransition } from "react";
import type { Delivery } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { HousePhoto } from "@/components/HousePhoto";
import { requestShowing, setDeliveryStatus, type ShowingState } from "./actions";
import styles from "./dashboard.module.css";

type Props = {
  delivery: Delivery;
  showingRequested: boolean;
  /** Reloads the list from the API after this card changes something. */
  onChanged: () => Promise<void>;
};

export function HomeCard({ delivery, showingRequested, onChanged }: Props) {
  const { listing: home, status } = delivery;
  const [pending, startTransition] = useTransition();
  const [asking, setAsking] = useState(false);

  const change = (next: typeof status) =>
    startTransition(async () => {
      await setDeliveryStatus(delivery.id, next);
      await onChanged();
    });

  return (
    <li className={`card ${styles.home}`} aria-busy={pending}>
      <HousePhoto hue={home.photo_hue} label={`Illustration for ${home.address}`} />
      <div className={styles.body}>
        <p className={styles.price}>{formatPrice(home.price)}</p>
        <p className={styles.facts}>
          {home.bedrooms} bd · {home.bathrooms} ba · {home.sqft.toLocaleString()} sq ft ·{" "}
          {home.lot_acres} acres
        </p>
        <h3>{home.address}</h3>
        <p className="small muted">
          {home.neighborhood}, {home.city}, {home.state} · Built {home.year_built}
        </p>
        <p className="small">{home.description}</p>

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
              <span className={styles.requested}>✓ Showing requested</span>
            ) : (
              !asking && (
                <button className="btn" onClick={() => setAsking(true)}>
                  Request showing
                </button>
              )
            ))}
        </div>

        {asking && !showingRequested && (
          <ShowingForm delivery={delivery} onCancel={() => setAsking(false)} onSent={onChanged} />
        )}
      </div>
    </li>
  );
}

type ShowingFormProps = {
  delivery: Delivery;
  onCancel: () => void;
  onSent: () => Promise<void>;
};

function ShowingForm({ delivery, onCancel, onSent }: ShowingFormProps) {
  const [state, formAction, pending] = useActionState<ShowingState, FormData>(
    async (prev, formData) => {
      const result = await requestShowing(delivery.id, delivery.listing_id, delivery.listing.address, prev, formData);
      if (result.done) await onSent();
      return result;
    },
    {},
  );
  const idBase = `showing-${delivery.id}`;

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
