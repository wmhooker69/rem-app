"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import type { Showing } from "@/lib/agent-data";
import { SHOWING_CLOSE_REASONS, type ShowingCloseReason, type ShowingStatus } from "@/lib/types";
import { formatDay, homePlace, priceOrNote } from "@/lib/format";
import {
  CLOSE_REASON_LABEL,
  OPEN_SHOWING,
  SHOWING_BADGE,
  closeMessage,
  closedStatus,
} from "@/lib/showing-rules";
import { closeShowing, setShowingStatus, type CloseShowingState } from "./actions";
import { FieldError } from "@/components/FieldError";
import styles from "./agent.module.css";

/** The statuses Marion moves an open showing through. */
const STEPS: ShowingStatus[] = ["requested", "scheduled", "completed"];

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
  const [closing, setClosing] = useState(false);
  const open = OPEN_SHOWING.includes(s.status);
  const next = closedStatus(s.status);

  return (
    <>
      <tr aria-busy={pending}>
        <td>
          <Link href={`/folder/${s.user_id}`}>{s.client?.full_name ?? s.client?.email}</Link>
          <br />
          <span className="small muted">{s.client?.phone ?? s.client?.email}</span>
        </td>
        <td>
          {s.listing?.address}, {s.listing?.city}
          <br />
          <span className="small muted">{s.listing && priceOrNote(s.listing)}</span>
        </td>
        <td>{s.preferred_times}</td>
        <td>{s.note}</td>
        <td className="small">{s.created_at.slice(0, 10)}</td>
        <td>
          {s.status === "declined" || s.status === "cancelled" ? (
            <span className={styles.closed}>
              {SHOWING_BADGE[s.status]}
              {s.close_reason && <> · {CLOSE_REASON_LABEL[s.close_reason]}</>}
              {s.responded_at && (
                <span className="muted"> · sent {formatDay(s.responded_at.slice(0, 10))}</span>
              )}
            </span>
          ) : (
            <div className={styles.statusCell}>
              <select
                aria-label="Showing status"
                value={s.status}
                disabled={pending}
                onChange={(e) => startTransition(() => setShowingStatus(s.id, e.target.value as ShowingStatus))}
              >
                {STEPS.map((st) => (
                  <option key={st} value={st}>{st[0].toUpperCase() + st.slice(1)}</option>
                ))}
              </select>
              {open && !closing && (
                <button type="button" className="btn btn-danger" onClick={() => setClosing(true)}>
                  {next === "declined" ? "Deny…" : "Cancel showing…"}
                </button>
              )}
            </div>
          )}
        </td>
      </tr>
      {open && closing && next && (
        <tr>
          <td colSpan={6} className={styles.closePanel}>
            <CloseShowingForm showing={s} next={next} onBack={() => setClosing(false)} />
          </td>
        </tr>
      )}
    </>
  );
}

function CloseShowingForm({
  showing: s,
  next,
  onBack,
}: {
  showing: Showing;
  next: ShowingStatus;
  onBack: () => void;
}) {
  const [state, action, pending] = useActionState<CloseShowingState, FormData>(
    closeShowing.bind(null, s.id),
    {},
  );
  const [reason, setReason] = useState<ShowingCloseReason | "">("");
  const [note, setNote] = useState("");
  // The "choose a reason" error goes away as soon as one is picked.
  const reasonError = reason ? undefined : state.reasonError;
  const id = (f: string) => `${f}-${s.id}`;
  // Same wording the server sends, so the preview is exactly what the client gets.
  const place = s.listing ? `${s.listing.address}, ${homePlace(s.listing, ", ")}` : "this home";
  const verb = next === "declined" ? "Deny" : "Cancel";

  return (
    <form action={action} className={styles.closeForm} noValidate>
      <p>
        <strong>{verb} {s.client?.full_name ?? s.client?.email}&apos;s showing</strong> for {place}
      </p>
      <div className={styles.closeFields}>
        <div className="field">
          <label htmlFor={id("reason")}>Reason</label>
          <select
            id={id("reason")}
            name="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as ShowingCloseReason | "")}
            required
            {...(reasonError ? { "aria-invalid": true, "aria-describedby": `${id("reason")}-error` } : {})}
          >
            <option value="">Choose a reason…</option>
            {SHOWING_CLOSE_REASONS.map((r) => (
              <option key={r} value={r}>{CLOSE_REASON_LABEL[r]}</option>
            ))}
          </select>
          <FieldError field={id("reason")} message={reasonError} />
        </div>
        <div className="field">
          <label htmlFor={id("response_note")}>Message to the client <span className="muted">(optional)</span></label>
          <textarea
            id={id("response_note")}
            name="response_note"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. I'll keep an eye out for similar homes in Haymount."
            {...(state.noteError ? { "aria-invalid": true, "aria-describedby": `${id("response_note")}-error` } : {})}
          />
          <FieldError field={id("response_note")} message={state.noteError} />
        </div>
      </div>

      {reason && (
        <div className={styles.preview}>
          <span className="small muted">The client will get this in their folder (and by email when email is on):</span>
          <p>{closeMessage(next, reason, place, note)}</p>
        </div>
      )}

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className={styles.closeButtons}>
        <button className="btn btn-danger" disabled={pending}>
          {pending ? "Sending…" : `${verb} and tell the client`}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onBack} disabled={pending}>
          Back
        </button>
      </div>
    </form>
  );
}
