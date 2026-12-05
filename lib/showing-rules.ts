/**
 * Showing statuses and Marion's reasons for denying or cancelling one.
 * Shared by the agent page, the buyer's pages, the folder note and the email,
 * so every place says the same thing.
 */
import type { ShowingCloseReason, ShowingStatus } from "./types";

/** What Marion picks from the "Deny or cancel" drop-down. */
export const CLOSE_REASON_LABEL: Record<ShowingCloseReason, string> = {
  home_removed: "Home removed",
  home_sold: "Home sold",
  listing_cancelled: "Listing cancelled",
  under_contract: "Under Contract",
};

/** The sentence the buyer reads for each reason. */
export const CLOSE_REASON_MESSAGE: Record<ShowingCloseReason, string> = {
  home_removed: "This home has been taken off the market.",
  home_sold: "This home has sold.",
  listing_cancelled: "The seller has cancelled this listing.",
  under_contract: "This home is now under contract.",
};

/** Short status for badges and buttons, as the buyer sees it. */
export const SHOWING_BADGE: Record<ShowingStatus, string> = {
  requested: "Showing requested",
  scheduled: "Showing scheduled",
  completed: "Toured",
  declined: "Showing declined",
  cancelled: "Showing cancelled",
};

/** Statuses Marion can still act on; the others are final. */
export const OPEN_SHOWING: readonly ShowingStatus[] = ["requested", "scheduled"];

/** A denied request becomes "declined"; a scheduled showing becomes "cancelled". */
export function closedStatus(current: ShowingStatus): ShowingStatus | null {
  if (current === "requested") return "declined";
  if (current === "scheduled") return "cancelled";
  return null;
}

/** "Showing declined · Home sold" */
export function showingBadge(s: { status: ShowingStatus; close_reason: ShowingCloseReason | null }) {
  return s.close_reason ? `${SHOWING_BADGE[s.status]} · ${CLOSE_REASON_LABEL[s.close_reason]}` : SHOWING_BADGE[s.status];
}

/** The message sent to the buyer (folder note and email). */
export function closeMessage(
  status: ShowingStatus,
  reason: ShowingCloseReason,
  place: string,
  note?: string | null,
) {
  const what = status === "declined" ? "Your showing request" : "Your scheduled showing";
  const verb = status === "declined" ? "was declined" : "was cancelled";
  return [`${what} for ${place} ${verb}. ${CLOSE_REASON_MESSAGE[reason]}`, note?.trim()]
    .filter(Boolean)
    .join("\n\n");
}
