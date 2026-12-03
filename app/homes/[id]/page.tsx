import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isConfigured, requireUser } from "@/lib/auth";
import { getHomeDetail } from "@/lib/homes";
import { getListingPreview } from "@/lib/listing-preview";
import { formatDay, formatPrice } from "@/lib/format";
import { HousePhoto } from "@/components/HousePhoto";
import { SetupNotice } from "@/components/SetupNotice";
import { HomeActions } from "@/app/dashboard/HomeActions";
import styles from "./home.module.css";
import type { ShowingStatus } from "@/lib/types";

/**
 * A unique title, description and link preview for each home. Reads only
 * public listing facts, so it works for logged-out link previewers too;
 * the image comes from ./opengraph-image.tsx.
 */
export async function generateMetadata({ params }: PageProps<"/homes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const home = await getListingPreview(Number(id));
  if (!home) return { title: "Home details · Real Estate by Marion" };

  const title = `${home.address}, ${home.city} · ${formatPrice(home.price)}`;
  const description = `${home.bedrooms} bd · ${home.bathrooms} ba · ${home.sqft.toLocaleString("en-US")} sq ft · ${home.lot_acres} acres in ${home.neighborhood}, ${home.city}, ${home.state}. Shared from Real Estate by Marion.`;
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
  cancelled: "Showing cancelled.",
};

async function HomeDetails({ id }: { id: number }) {
  if (!isConfigured()) return <SetupNotice />;
  const viewer = await requireUser();
  const home = await getHomeDetail(viewer, id);
  if (!home) notFound();

  const { listing: l, delivery, showing } = home;
  const pricePerSqft = Math.round(l.price / l.sqft);

  return (
    <>
      <p className="small">
        <Link href={viewer.role === "agent" ? "/agent" : "/dashboard"}>
          ← {viewer.role === "agent" ? "All clients" : "Back to my homes"}
        </Link>
      </p>

      <article className={styles.layout}>
        <div className={styles.photo}>
          <HousePhoto hue={l.photo_hue} label={`Illustration for ${l.address}`} />
        </div>

        <div className={styles.info}>
          <p className={styles.eyebrow}>
            {l.neighborhood} · {l.city}, {l.state}
          </p>
          <h1>{l.address}</h1>
          <p className={styles.price}>{formatPrice(l.price)}</p>

          <dl className={styles.facts}>
            <div><dt>Bedrooms</dt><dd>{l.bedrooms}</dd></div>
            <div><dt>Bathrooms</dt><dd>{l.bathrooms}</dd></div>
            <div><dt>Square feet</dt><dd>{l.sqft.toLocaleString()}</dd></div>
            <div><dt>Land</dt><dd>{l.lot_acres} acres</dd></div>
            <div><dt>Built</dt><dd>{l.year_built}</dd></div>
            <div><dt>Price / sq ft</dt><dd>{formatPrice(pricePerSqft)}</dd></div>
          </dl>

          <p>{l.description}</p>
          <p className="small muted">
            Listed {formatDay(l.listed_on)}
            {delivery && <> · Sent to you {formatDay(delivery.delivered_on)}</>}
          </p>

          {showing && (
            <p className="notice small">
              {SHOWING_LABEL[showing.status]} You asked for: {showing.preferred_times}
            </p>
          )}

          {delivery && (
            <HomeActions
              deliveryId={delivery.id}
              listingId={l.id}
              address={l.address}
              status={delivery.status}
              showingRequested={showing !== null}
            />
          )}
        </div>
      </article>
    </>
  );
}
