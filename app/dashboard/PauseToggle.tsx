"use client";

import { useTransition } from "react";
import { setPushesPaused } from "./actions";
import styles from "./dashboard.module.css";

export function PauseToggle({ paused }: { paused: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className={styles.pause} aria-live="polite">
      <span className={paused ? styles.dotOff : styles.dotOn} aria-hidden />
      <span className="small">
        {paused ? "Daily homes are paused" : "5 new homes arrive each morning"}
      </span>
      <button
        className={paused ? "btn" : "btn btn-quiet"}
        disabled={pending}
        onClick={() => startTransition(() => setPushesPaused(!paused))}
      >
        {pending ? "Saving…" : paused ? "Resume" : "Pause"}
      </button>
    </div>
  );
}
