import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isConfigured, requireUser } from "@/lib/auth";
import { getHomeDetail } from "@/lib/homes";
import { formatDay, formatPrice } from "@/lib/format";
import { HousePhoto } from "@/components/HousePhoto";
import { SetupNotice } from "@/components/SetupNotice";
import { HomeActions } from "@/app/dashboard/HomeActions";
import styles from "./home.module.css";

export const metadata: Metadata = { title: "Home details · Real Estate by Marion" };

export default function HomePage({ params }: PageProps<"/homes/[id]">) {
  return (
    <div className="container">
      <Suspense fallback={<p className="muted">Loading home…</p>}>
        {params.then(({ id }) => (
          <HomeDetails id={Number(id)} />
        ))}
      </Suspense>
    </div>
  );
}

const SHOWING_LABEL: Record<string, string> = {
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
              {SHOWING_LABEL[showing.status] ?? showing.status} You asked for: {showing.preferred_times}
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
