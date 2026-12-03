"use client";

import { useActionState } from "react";
import { addListing } from "./actions";

/** "Add to my homes" for one search result; the server opens the home when done. */
export function AddListingButton({ listingId, address }: { listingId: number; address: string }) {
  const [state, action, pending] = useActionState(() => addListing(listingId), {});
  return (
    <form action={action}>
      <button className="btn btn-gold" disabled={pending} aria-label={`Add ${address} to my homes`}>
        {pending ? "Adding…" : "+ Add to my homes"}
      </button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
