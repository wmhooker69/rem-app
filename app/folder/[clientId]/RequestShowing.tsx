"use client";

import { useActionState, useState } from "react";
import { requestShowing, type ShowingState } from "@/app/dashboard/actions";
import styles from "./folder.module.css";

type Props = { deliveryId: number; listingId: number; address: string };

/** "Request showing" for one home in My Cart. Opens a short form, then Marion is notified. */
export function RequestShowing({ deliveryId, listingId, address }: Props) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button className="btn" onClick={() => setAsking(true)}>
        Request showing
      </button>
    );
  }
  return <ShowingForm deliveryId={deliveryId} listingId={listingId} address={address} onCancel={() => setAsking(false)} />;
}

function ShowingForm({ deliveryId, listingId, address, onCancel }: Props & { onCancel: () => void }) {
  const action = requestShowing.bind(null, deliveryId, listingId, address);
  const [state, formAction, pending] = useActionState<ShowingState, FormData>(action, {});
  const idBase = `showing-${deliveryId}`;

  return (
    <form action={formAction} className={styles.showingForm}>
      <div className="field">
        <label htmlFor={`${idBase}-times`} className="small">When could you see it?</label>
        <input id={`${idBase}-times`} name="preferred_times" placeholder="e.g. Sat morning, weekdays after 5" required />
      </div>
      <div className="field">
        <label htmlFor={`${idBase}-note`} className="small">Note for Marion <span className="muted">(optional)</span></label>
        <textarea id={`${idBase}-note`} name="note" rows={2} />
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className={styles.noteButtons}>
        <button className="btn" disabled={pending}>{pending ? "Sending…" : "Send request"}</button>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
