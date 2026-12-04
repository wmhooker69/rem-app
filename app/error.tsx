"use client"; // Error screens must be Client Components

import Link from "next/link";
import { useTransition } from "react";

/**
 * Catch-all error screen for any page without its own error.tsx
 * (agent, folder, criteria, add a home, sign-in pages). The server logs the cause.
 */
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="container">
      <div className="notice stack" role="alert">
        <p><strong>Something went wrong loading this page.</strong></p>
        <p className="small muted">This is usually a brief connection problem. Please try again.</p>
        <p>
          <button className="btn" disabled={pending} onClick={() => startTransition(retry)}>
            {pending ? "Trying…" : "Try again"}
          </button>{" "}
          <Link href="/">Back to home</Link>
        </p>
      </div>
    </div>
  );
}
