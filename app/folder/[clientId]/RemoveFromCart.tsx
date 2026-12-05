"use client";

import { useTransition } from "react";
import { setDeliveryStatus } from "@/app/dashboard/actions";

/** Removes one home from My Cart (sets its delivery to "removed"); the folder then drops it. */
export function RemoveFromCart({ deliveryId, address }: { deliveryId: number; address: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      className="btn btn-danger"
      disabled={pending}
      aria-label={`Remove ${address} from My Cart`}
      onClick={() => startTransition(() => setDeliveryStatus(deliveryId, "removed"))}
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}
