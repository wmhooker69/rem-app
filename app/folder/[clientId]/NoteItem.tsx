"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { FolderNote } from "@/lib/folder";
import { checkBody } from "@/lib/note-rules";
import styles from "./folder.module.css";

type Props = { note: FolderNote; mine: boolean; postedOn: string };

/** One note. Its author can edit it (PATCH) or delete it (DELETE). */
export function NoteItem({ note, mine, postedOn }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.body);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send(method: "PATCH" | "DELETE") {
    if (method === "PATCH") {
      const problem = checkBody(draft);
      if (problem) return setError(problem);
    }
    setError(null);
    startTransition(async () => {
      const res = await fetch(`/api/notes/${note.id}`, {
        method,
        headers: method === "PATCH" ? { "Content-Type": "application/json" } : undefined,
        body: method === "PATCH" ? JSON.stringify({ body: draft }) : undefined,
      }).catch(() => null);
      if (!res?.ok) {
        const data = await res?.json().catch(() => null);
        setError(data?.error ?? "That didn't work. Please try again.");
        return;
      }
      setEditing(false);
      router.refresh();
    });
  }

  const label = note.author_role === "agent" ? `${note.author_name} (agent)` : note.author_name;

  return (
    <li className={note.author_role === "agent" ? styles.fromAgent : styles.fromClient} aria-busy={pending}>
      <p className={styles.noteMeta}>
        <strong>{label}</strong> · {postedOn}
        {note.updated_at && " · edited"}
      </p>

      {editing ? (
        <div className={styles.noteEdit}>
          <label htmlFor={`note-${note.id}`} className="small">Edit note</label>
          <textarea
            id={`note-${note.id}`}
            rows={3}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(checkBody(e.target.value));
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `note-${note.id}-error` : undefined}
          />
          {error && (
            <span id={`note-${note.id}-error`} className="field-error" role="alert">{error}</span>
          )}
          <div className={styles.noteButtons}>
            <button className="btn" disabled={pending} onClick={() => send("PATCH")}>
              {pending ? "Saving…" : "Save"}
            </button>
            <button
              className="btn btn-quiet"
              disabled={pending}
              onClick={() => {
                setEditing(false);
                setDraft(note.body);
                setError(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className={styles.noteBody}>{note.body}</p>
      )}

      {error && !editing && <p className="error" role="alert">{error}</p>}

      {mine && !editing && (
        <div className={styles.noteButtons}>
          <button className={styles.linkButton} disabled={pending} onClick={() => setEditing(true)}>
            Edit
          </button>
          <button
            className={`${styles.linkButton} ${styles.danger}`}
            disabled={pending}
            onClick={() => {
              if (window.confirm("Delete this note? This can't be undone.")) send("DELETE");
            }}
          >
            {pending ? "Deleting…" : "Delete"}
          </button>
        </div>
      )}
    </li>
  );
}
