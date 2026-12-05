"use client"; // Error screens must be Client Components

import { useTransition } from "react";
import Link from "next/link";

/** Shown if a home's details fail to load (the server logs the cause). */
export default function HomeError({ retry }: { error: unknown; retry: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="container">
      <div className="notice stack" role="alert">
        <p><strong>We couldn&apos;t load this home.</strong></p>
        <p className="small muted">This is usually a brief connection problem. Please try again.</p>
        <p style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <button className="btn" disabled={pending} onClick={() => startTransition(retry)}>
            {pending ? "Trying…" : "Try again"}
          </button>
          <Link href="/dashboard">Back to New Listings</Link>
        </p>
      </div>
    </div>
  );
}
