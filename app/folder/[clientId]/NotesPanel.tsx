"use client";

import { useCallback, useEffect, useState } from "react";
import type { Note } from "@/lib/types";
import { formatDay } from "@/lib/format";
import { NoteForm } from "./NoteForm";
import { NoteItem } from "./NoteItem";
import styles from "./folder.module.css";

type Props = { clientId: string; isAgent: boolean; viewerId: string };

type Loaded = { ok: true; notes: Note[] } | { ok: false; message: string };

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  // After a post, edit or delete the list reloads in place; if that reload fails the
  // notes already shown stay up and a small retry line appears above them.
  | { status: "ready"; notes: Note[]; refreshing: boolean; refreshError: string | null };

/**
 * The folder's follow-up notes, loaded in the browser with GET /api/notes?clientId=…
 * Shows its own loading, error-with-retry, empty and list states.
 */
export function NotesPanel({ clientId, isAgent, viewerId }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadNotes(clientId, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setState((prev) => {
        if (result.ok) return { status: "ready", notes: result.notes, refreshing: false, refreshError: null };
        if (prev.status === "ready") return { ...prev, refreshing: false, refreshError: result.message };
        return { status: "error", message: result.message };
      });
    });
    return () => controller.abort();
  }, [clientId, request]);

  /** Start over from the spinner (used by the full error screen). */
  const retry = () => {
    setState({ status: "loading" });
    setRequest((n) => n + 1);
  };

  /** Reload while keeping the current list on screen (after a change, or the small retry). */
  const reload = useCallback(() => {
    setState((prev) => (prev.status === "ready" ? { ...prev, refreshing: true, refreshError: null } : { status: "loading" }));
    setRequest((n) => n + 1);
  }, []);

  /** One list of notes (or an empty message). Reused for the two buyer groups and the agent list. */
  const renderNotes = (notes: Note[], emptyText: string, refreshing: boolean) =>
    notes.length === 0 ? (
      <p className="small muted">{emptyText}</p>
    ) : (
      <ol className={styles.notes} style={refreshing ? { opacity: 0.6 } : undefined}>
        {notes.map((n) => (
          <NoteItem
            key={n.id}
            note={n}
            mine={n.author_id === viewerId}
            postedOn={formatDay(n.created_at.slice(0, 10))}
            onSaved={reload}
          />
        ))}
      </ol>
    );

  return (
    <section aria-label={isAgent ? "Follow-up notes" : "Messages with Marion"} className="card">
      <NoteForm clientId={clientId} isAgent={isAgent} onSaved={reload} />

      <div aria-live="polite" aria-busy={state.status === "loading" || (state.status === "ready" && state.refreshing)}>
        {state.status === "loading" && <NotesSkeleton />}

        {state.status === "error" && (
          <div className={styles.notesError} role="alert">
            <p className="small">
              <strong>Couldn&rsquo;t load notes.</strong> {state.message}
            </p>
            <button type="button" className="btn btn-quiet" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {state.status === "ready" && (
          <>
            {state.refreshError && (
              <p className={`small ${styles.notesWarning}`} role="alert">
                Couldn&rsquo;t refresh notes. {state.refreshError}{" "}
                <button type="button" className={styles.linkButton} onClick={reload}>
                  Try again
                </button>
              </p>
            )}
            {isAgent ? (
              renderNotes(
                state.notes,
                "No notes yet. Notes you post here are shared with the client.",
                state.refreshing,
              )
            ) : (
              <>
                <h3 className={styles.cardTitle}>Message to Agent</h3>
                {renderNotes(
                  state.notes.filter((n) => n.author_role !== "agent"),
                  "You haven’t sent Marion a message yet.",
                  state.refreshing,
                )}
                <h3 className={`${styles.cardTitle} ${styles.replyHeading}`}>Reply from Agent</h3>
                {renderNotes(
                  state.notes.filter((n) => n.author_role === "agent"),
                  "No replies from Marion yet.",
                  state.refreshing,
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function NotesSkeleton() {
  return (
    <div className={styles.notes}>
      <span className="visually-hidden">Loading notes…</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className={styles.noteSkeleton} aria-hidden="true">
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

async function loadNotes(clientId: string, signal: AbortSignal): Promise<Loaded> {
  try {
    const res = await fetch(`/api/notes?clientId=${encodeURIComponent(clientId)}`, { signal, cache: "no-store" });
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const message = (data as { error?: string } | null)?.error;
      return { ok: false, message: message ?? `The server answered with error ${res.status}.` };
    }
    if (!Array.isArray(data)) return { ok: false, message: "The server sent something unexpected." };
    return { ok: true, notes: data as Note[] };
  } catch {
    // An aborted request is ignored by the caller; anything else is a network problem.
    return { ok: false, message: "Check your connection and try again." };
  }
}
