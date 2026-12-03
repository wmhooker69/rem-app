"use client";

import { useState, useTransition } from "react";
import { runBatchNow } from "./actions";
import type { BatchSummary } from "@/lib/batch";

export function RunBatchButton() {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<BatchSummary | null>(null);

  return (
    <div aria-live="polite">
      <button
        className="btn"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await runBatchNow()))}
      >
        {pending ? "Sending…" : "Send today's homes now"}
      </button>
      {result && (
        <p className="small muted">
          Sent to {result.sent} · already had today&apos;s: {result.skippedAlreadyToday} · no
          new matches: {result.noNewMatches}
          {result.failed > 0 && ` · failed: ${result.failed}`}
        </p>
      )}
    </div>
  );
}
