import "server-only";
import { Resend } from "resend";
import type { Listing } from "./types";
import { formatPrice } from "./format";
import { escapeHtml as e } from "./html";

/** Emails a client their new homes. Skips quietly if Resend isn't set up. */
export async function sendBatchEmail(to: string, name: string | null, homes: Listing[]) {
  if (!process.env.RESEND_API_KEY) {
    console.log(`[email skipped: no RESEND_API_KEY] ${homes.length} homes for ${to}`);
    return;
  }
  // Everything inserted below is escaped: names come from sign-up forms and
  // listings will come from an outside feed, so neither is trusted HTML.
  const dashboardUrl = e(`${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/dashboard`);
  const list = homes
    .map(
      (h) =>
        `<li style="margin-bottom:12px"><strong>${formatPrice(h.price)}</strong> · ${h.bedrooms} bd · ${h.bathrooms} ba · ${h.sqft.toLocaleString()} sq ft<br>${e(h.address)}, ${e(h.city)} (${e(h.neighborhood)})</li>`,
    )
    .join("");

  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "Marion <onboarding@resend.dev>",
    to,
    subject: `${homes.length} new home${homes.length === 1 ? "" : "s"} picked for you`,
    html: `
      <div style="font-family:Arial,sans-serif;color:#1a1a1c;max-width:560px">
        <p>Hi ${e(name?.split(" ")[0] || "there")},</p>
        <p>Here are today's homes that match your search:</p>
        <ul style="padding-left:18px">${list}</ul>
        <p><a href="${dashboardUrl}" style="background:#0c0c0d;color:#d9aa2b;padding:10px 16px;border-radius:8px;text-decoration:none">See them and pick favorites</a></p>
        <p style="color:#5e6b6e;font-size:13px">Want a break? You can pause these anytime from <a href="${dashboardUrl}">your dashboard</a>.</p>
        <p>— Marion</p>
      </div>`,
  });
  if (error) console.error(`[email failed] ${to}: ${error.message}`);
}
