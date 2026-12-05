import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isConfigured, requireUser } from "@/lib/auth";
import { getHomeDetail } from "@/lib/homes";
import { getListingPreview } from "@/lib/listing-preview";
import { formatDay, formatPrice, homeFacts, homePlace, priceOrNote } from "@/lib/format";
import { HousePhoto } from "@/components/HousePhoto";
import { SetupNotice } from "@/components/SetupNotice";
import { HomeActions } from "@/app/dashboard/HomeActions";
import styles from "./home.module.css";
import type { ShowingStatus } from "@/lib/types";
import { CLOSE_REASON_MESSAGE } from "@/lib/showing-rules";

/**
 * A unique title, description and link preview for each home. Reads only
 * public listing facts, so it works for logged-out link previewers too;
 * the image comes from ./opengraph-image.tsx.
 */
export async function generateMetadata({ params }: PageProps<"/homes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const home = await getListingPreview(Number(id));
  if (!home) return { title: "Home details · Real Estate by Marion" };

  const title = `${home.address}, ${home.city} · ${priceOrNote(home)}`;
  const description = `${homeFacts(home)} in ${homePlace(home, ", ")}. Shared from Real Estate by Marion.`;
  return {
    title: `${title} · Real Estate by Marion`,
    description,
    openGraph: { title, description, type: "website", url: `/homes/${home.id}`, siteName: "Real Estate by Marion" },
    twitter: { card: "summary_large_image", title, description },
  };
}

// loading.tsx shows while this loads; error.tsx shows if it fails.
export default async function HomePage({ params }: PageProps<"/homes/[id]">) {
  const { id } = await params;
  return (
    <div className="container">
      <HomeDetails id={Number(id)} />
    </div>
  );
}

const SHOWING_LABEL: Record<ShowingStatus, string> = {
  requested: "Showing requested. Marion will be in touch to confirm.",
  scheduled: "Showing scheduled.",
  completed: "You've toured this home.",
  declined: "Marion couldn't set up this showing.",
  cancelled: "Marion cancelled this showing.",
};

async function HomeDetails({ id }: { id: number }) {
  if (!isConfigured()) return <SetupNotice />;
  const viewer = await requireUser();
  const home = await getHomeDetail(viewer, id);
  if (!home) notFound();

  const { listing: l, delivery, showing } = home;
  const pricePerSqft = l.price != null && l.sqft ? formatPrice(Math.round(l.price / l.sqft)) : null;
  const addedByBuyer = l.added_by !== null;
  const known = (v: number | string | null, unit = "") => (v == null ? "Not added" : `${v}${unit}`);

  return (
    <>
      <p className="small">
        <Link href={viewer.role === "agent" ? "/agent" : "/dashboard"}>
          ← {viewer.role === "agent" ? "All clients" : "Back to New Listings"}
        </Link>
      </p>

      <article className={styles.layout}>
        <div className={styles.photo}>
          <HousePhoto hue={l.photo_hue} label={`Illustration for ${l.address}`} />
        </div>

        <div className={styles.info}>
          <p className={styles.eyebrow}>
            {homePlace(l)}
          </p>
          <h1>{l.address}</h1>
          <p className={styles.price}>{priceOrNote(l)}</p>

          <dl className={styles.facts}>
            <div><dt>Bedrooms</dt><dd>{known(l.bedrooms)}</dd></div>
            <div><dt>Bathrooms</dt><dd>{known(l.bathrooms == null ? null : Number(l.bathrooms))}</dd></div>
            <div><dt>Square feet</dt><dd>{known(l.sqft == null ? null : l.sqft.toLocaleString())}</dd></div>
            <div><dt>Land</dt><dd>{known(l.lot_acres == null ? null : Number(l.lot_acres), " acres")}</dd></div>
            <div><dt>Built</dt><dd>{known(l.year_built)}</dd></div>
            <div><dt>Price / sq ft</dt><dd>{pricePerSqft ?? "Not added"}</dd></div>
          </dl>

          {addedByBuyer ? (
            <p className="notice small">
              {viewer.role === "agent" ? "Your client added this home themselves." : "You added this home, so Marion will look into it."}
              {l.description && <><br /><span className="muted">Note:</span> {l.description}</>}
            </p>
          ) : (
            <p>{l.description}</p>
          )}
          <p className="small muted">
            {addedByBuyer ? <>Added {formatDay(l.listed_on)}</> : <>Listed {formatDay(l.listed_on)}</>}
            {delivery && !addedByBuyer && (
              <> · {delivery.source === "client" ? "Added to your homes" : "Sent to you"} {formatDay(delivery.delivered_on)}</>
            )}
          </p>

          {showing && (
            <p className="notice small">
              {SHOWING_LABEL[showing.status]}{" "}
              {showing.close_reason ? (
                <>
                  <strong>{CLOSE_REASON_MESSAGE[showing.close_reason]}</strong>
                  {showing.response_note && <><br />Marion: “{showing.response_note}”</>}
                </>
              ) : (
                <>You asked for: {showing.preferred_times}</>
              )}
            </p>
          )}

          {delivery && (
            <HomeActions
              deliveryId={delivery.id}
              listingId={l.id}
              address={l.address}
              status={delivery.status}
              showing={showing}
            />
          )}
        </div>
      </article>
    </>
  );
}
