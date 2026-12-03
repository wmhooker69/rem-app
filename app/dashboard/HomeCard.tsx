import Link from "next/link";
import type { Delivery } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { HousePhoto } from "@/components/HousePhoto";
import { HomeActions } from "./HomeActions";
import styles from "./dashboard.module.css";

type Props = { delivery: Delivery; showingRequested: boolean };

export function HomeCard({ delivery, showingRequested }: Props) {
  const { listing: home } = delivery;
  const href = `/homes/${home.id}`;

  return (
    <li className={`card ${styles.home}`}>
      <Link href={href} tabIndex={-1} aria-hidden>
        <HousePhoto hue={home.photo_hue} label="" />
      </Link>
      <div className={styles.body}>
        <p className={styles.price}>{formatPrice(home.price)}</p>
        <p className={styles.facts}>
          {home.bedrooms} bd · {home.bathrooms} ba · {home.sqft.toLocaleString()} sq ft ·{" "}
          {home.lot_acres} acres
        </p>
        <h3>
          <Link href={href} className={styles.titleLink}>{home.address}</Link>
        </h3>
        <p className="small muted">
          {home.neighborhood}, {home.city}, {home.state} · Built {home.year_built}
        </p>
        <p className="small">{home.description}</p>
        <p className="small">
          <Link href={href}>View details →</Link>
        </p>

        <HomeActions
          deliveryId={delivery.id}
          listingId={home.id}
          address={home.address}
          status={delivery.status}
          showingRequested={showingRequested}
        />
      </div>
    </li>
  );
}
