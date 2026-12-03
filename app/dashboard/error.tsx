"use client"; // Error screens must be Client Components

import { useTransition } from "react";

/** Shown if the server couldn't load the home list (the server logs the cause). */
export default function DashboardError({ retry }: { error: unknown; retry: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="container">
      <div className="notice stack" role="alert">
        <p><strong>We couldn&apos;t load your homes.</strong></p>
        <p className="small muted">This is usually a brief connection problem. Please try again.</p>
        <p>
          <button className="btn" disabled={pending} onClick={() => startTransition(retry)}>
            {pending ? "Trying…" : "Try again"}
          </button>
        </p>
      </div>
    </div>
  );
}
