import Link from "next/link";
import type { Delivery } from "@/lib/types";
import type { ShowingSummary } from "@/lib/homes";
import { homeFacts, homePlace, priceOrNote } from "@/lib/format";
import { HousePhoto } from "@/components/HousePhoto";
import { HomeActions } from "./HomeActions";
import styles from "./dashboard.module.css";

type Props = { delivery: Delivery; showing: ShowingSummary | null };

export function HomeCard({ delivery, showing }: Props) {
  const { listing: home } = delivery;
  const href = `/homes/${home.id}`;

  return (
    <li className={`card ${styles.home}`}>
      <Link href={href} tabIndex={-1} aria-hidden>
        <HousePhoto hue={home.photo_hue} label="" />
      </Link>
      <div className={styles.body}>
        {delivery.source === "client" && <p className={styles.addedBadge}>Added by you</p>}
        <p className={styles.price}>{priceOrNote(home)}</p>
        <p className={styles.facts}>{homeFacts(home)}</p>
        <h3>
          <Link href={href} className={styles.titleLink}>{home.address}</Link>
        </h3>
        <p className="small muted">
          {homePlace(home, ", ")}
          {home.year_built != null && <> · Built {home.year_built}</>}
        </p>
        {home.description && (
          <p className="small">
            {home.added_by && <span className="muted">Your note: </span>}
            {home.description}
          </p>
        )}
        <p className="small">
          <Link href={href}>View details →</Link>
        </p>

        <HomeActions
          deliveryId={delivery.id}
          listingId={home.id}
          address={home.address}
          status={delivery.status}
          showing={showing}
        />
      </div>
    </li>
  );
}
