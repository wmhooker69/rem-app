"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { checkBody, MAX_NOTE } from "@/lib/note-rules";
import styles from "./folder.module.css";

/** Posts a new note with POST /api/notes, then re-renders the server list. */
export function NoteForm({ clientId, isAgent }: { clientId: string; isAgent: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = checkBody(body);
    if (problem) return setError(problem);
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, body }),
      }).catch(() => null);
      if (!res?.ok) {
        const data = await res?.json().catch(() => null);
        setError(data?.error ?? "Couldn't post your note. Please try again.");
        return;
      }
      setBody("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className={styles.noteForm}>
      <label htmlFor="note-body" className="small">
        {isAgent ? "Add a follow-up note (the client will see it)" : "Send Marion a note"}
      </label>
      <textarea
        id="note-body"
        name="body"
        rows={3}
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
          if (error) setError(checkBody(e.target.value));
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "note-body-error" : "note-body-count"}
        placeholder={isAgent ? "e.g. Booked 2616 Bragg Rd for Saturday at 10am." : "e.g. Could we see the Haymount homes this weekend?"}
      />
      {error ? (
        <span id="note-body-error" className="field-error" role="alert">{error}</span>
      ) : (
        <span id="note-body-count" className="hint">
          {body.trim().length.toLocaleString()} / {MAX_NOTE.toLocaleString()} characters
        </span>
      )}
      <div>
        <button className="btn" disabled={pending}>{pending ? "Posting…" : "Post note"}</button>
      </div>
    </form>
  );
}
