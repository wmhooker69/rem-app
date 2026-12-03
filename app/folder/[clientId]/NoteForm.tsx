"use client";

import { useActionState } from "react";
import { addNote, type NoteState } from "./actions";
import styles from "./folder.module.css";

export function NoteForm({ clientId, isAgent }: { clientId: string; isAgent: boolean }) {
  const [state, action, pending] = useActionState<NoteState, FormData>(addNote.bind(null, clientId), {});

  return (
    // key resets the textarea after each successful note
    <form action={action} className={styles.noteForm} key={state.sent ?? 0}>
      <label htmlFor="note-body" className="small">
        {isAgent ? "Add a follow-up note (the client will see it)" : "Send Marion a note"}
      </label>
      <textarea
        id="note-body"
        name="body"
        rows={3}
        maxLength={2000}
        placeholder={isAgent ? "e.g. Booked 2616 Bragg Rd for Saturday at 10am." : "e.g. Could we see the Haymount homes this weekend?"}
        required
      />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div>
        <button className="btn" disabled={pending}>{pending ? "Posting…" : "Post note"}</button>
      </div>
    </form>
  );
}
