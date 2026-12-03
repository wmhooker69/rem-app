import { getCurrentUser } from "@/lib/auth";
import { getHomesFor } from "@/lib/homes";

const noStore = { "Cache-Control": "private, no-store" };

/**
 * GET /api/homes
 * The logged-in buyer's homes as JSON. The dashboard list reads from here.
 *
 * 200 { homes: [...], showings: { [listingId]: { status, close_reason } } }
 * 401 { error } when nobody is logged in
 * 403 { error } for the agent account, which has no homes of its own
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Please log in to see your homes." }, { status: 401, headers: noStore });
  }
  if (user.role === "agent") {
    return Response.json({ error: "Agent accounts don't have a home list." }, { status: 403, headers: noStore });
  }

  try {
    return Response.json(await getHomesFor(user.id), { headers: noStore });
  } catch {
    return Response.json({ error: "Couldn't load your homes. Please try again." }, { status: 500, headers: noStore });
  }
}
