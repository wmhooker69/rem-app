import { getCurrentUser } from "@/lib/auth";
import { getClientRows, type ClientRow } from "@/lib/agent-data";
import { isoDay } from "@/lib/dates";

const COLUMNS: [keyof ClientRow, string][] = [
  ["name", "Name"], ["email", "Email"], ["phone", "Phone"], ["joined", "Joined"],
  ["timeframe", "Timeframe"], ["area", "Area"], ["bedrooms", "Bedrooms"],
  ["bathrooms", "Bathrooms"], ["sqft", "Sq ft"], ["budget", "Budget"], ["land", "Land"],
  ["pushes", "Daily homes"], ["sent", "Homes sent"], ["favorites", "Favorites"],
  ["removed", "Removed"], ["showings", "Showings requested"], ["openTasks", "Open tasks"],
];

/** Wraps a value in quotes and doubles inner quotes, so commas don't break columns. */
function cell(value: unknown) {
  let s = String(value ?? "");
  // Stop spreadsheet apps from treating text as a formula
  // (phone numbers like +1 717… are left alone).
  if (/^[=+\-@]/.test(s) && !/^\+?[\d\s().-]+$/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Downloads the client list as a CSV that opens in Excel or Google Sheets. */
export async function GET() {
  const user = await getCurrentUser();
  if (user?.role !== "agent") return new Response("Not allowed", { status: 403 });

  const rows = await getClientRows();
  const csv = [
    COLUMNS.map(([, label]) => cell(label)).join(","),
    ...rows.map((r) => COLUMNS.map(([key]) => cell(r[key])).join(",")),
  ].join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rem-clients-${isoDay()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
