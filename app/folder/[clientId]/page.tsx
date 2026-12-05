import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { isConfigured, getCurrentUser } from "@/lib/auth";
import { getFolder, type FolderHome } from "@/lib/folder";
import { formatDay, homeFacts, priceOrNote } from "@/lib/format";
import { HousePhoto } from "@/components/HousePhoto";
import { SetupNotice } from "@/components/SetupNotice";
import { NotesPanel } from "./NotesPanel";
import { RequestShowing } from "./RequestShowing";
import { RemoveFromCart } from "./RemoveFromCart";
import styles from "./folder.module.css";
import { CLOSE_REASON_MESSAGE, showingBadge } from "@/lib/showing-rules";

/** The buyer sees "My Cart"; Marion sees that she's in a client's folder. */
export async function generateMetadata(): Promise<Metadata> {
  const user = isConfigured() ? await getCurrentUser() : null;
  const title = user?.role === "agent" ? "Client folder · Real Estate by Marion" : "My Cart · Real Estate by Marion";
  return { title };
}

export default function FolderPage({ params }: PageProps<"/folder/[clientId]">) {
  return (
    <div className="container">
      <Suspense fallback={<p className="muted">Opening folder…</p>}>
        {params.then(({ clientId }) => (
          <Folder clientId={clientId} />
        ))}
      </Suspense>
    </div>
  );
}


const dateOf = (iso: string) => formatDay(iso.slice(0, 10));

async function Folder({ clientId }: { clientId: string }) {
  if (!isConfigured()) return <SetupNotice />;
  const { viewer, isAgent, client, search, homes, tasks } = await getFolder(clientId);
  const name = client.full_name ?? client.email;

  return (
    <>
      {isAgent && (
        <p className="small">
          <Link href="/agent">← All clients</Link>
        </p>
      )}
      <div className={styles.top}>
        <div>
          <p className={styles.eyebrow}>Client folder</p>
          <h1>{isAgent ? name : "My Cart"}</h1>
          <p className="muted small">
            {isAgent ? (
              <>
                <a href={`mailto:${client.email}`}>{client.email}</a>
                {client.phone && <> · <a href={`tel:${client.phone}`}>{client.phone}</a></>} ·{" "}
              </>
            ) : null}
            Joined {dateOf(client.created_at)}
          </p>
        </div>
      </div>

      <div className={styles.layout}>
        <section aria-labelledby="homes" className={styles.main}>
          <h2 id="homes">Home Search</h2>
          <p className="small muted">Favorites and homes with a showing request.</p>
          {homes.length === 0 ? (
            <p className="notice">
              {isAgent
                ? "No favorites or showing requests yet."
                : <>No favorites yet. Tap ♡ Move to Cart on a home in <Link href="/dashboard">Listings</Link> to add it here.</>}
            </p>
          ) : (
            <ul className={styles.homes}>
              {homes.map((h) => (
                <HomeThumb key={h.listing.id} home={h} isAgent={isAgent} />
              ))}
            </ul>
          )}
        </section>

        <aside className={styles.side}>
          <section aria-labelledby="search" className="card">
            <h2 id="search" className={styles.cardTitle}>Search</h2>
            {search ? (
              <dl className={styles.facts}>
                <dt>Area</dt><dd>{search.area}</dd>
                <dt>Budget</dt><dd>{search.budget}</dd>
                <dt>Beds / baths</dt><dd>{search.bedrooms} / {search.bathrooms}</dd>
                <dt>Size</dt><dd>{search.sqft} sq ft</dd>
                <dt>Land</dt><dd>{search.land}</dd>
                <dt>Timeframe</dt><dd>{search.timeframe}</dd>
              </dl>
            ) : (
              <p className="small muted">No search saved yet.</p>
            )}
            {!isAgent && <p className="small"><Link href="/criteria">Edit search</Link></p>}
          </section>

          {isAgent && (
            <section aria-labelledby="tasks" className="card">
              <h2 id="tasks" className={styles.cardTitle}>Your open tasks <span className={styles.private}>Only you see this</span></h2>
              {tasks.length === 0 ? (
                <p className="small muted">Nothing open for this client.</p>
              ) : (
                <ul className={styles.tasks}>
                  {tasks.map((t) => (
                    <li key={t.id} className="small">
                      <strong>{formatDay(t.due_on)}</strong> · {t.title}
                    </li>
                  ))}
                </ul>
              )}
              <p className="small"><Link href="/agent">Manage tasks</Link></p>
            </section>
          )}

          <NotesPanel clientId={client.id} isAgent={isAgent} viewerId={viewer.id} />
        </aside>
      </div>
    </>
  );
}

function HomeThumb({ home, isAgent }: { home: FolderHome; isAgent: boolean }) {
  const { listing: l, showing, deliveryId, status } = home;
  return (
    <li className={`card ${styles.home}`}>
      <HousePhoto hue={l.photo_hue} label={`Illustration for ${l.address}`} />
      <div className={styles.homeBody}>
        {showing && (
          <span className={styles[`badge_${showing.status}`] ?? styles.badge}>{showingBadge(showing)}</span>
        )}
        {!isAgent && deliveryId != null && status !== "removed" && !showing && (
          <RequestShowing deliveryId={deliveryId} listingId={l.id} address={l.address} />
        )}
        <p className={styles.price}>{priceOrNote(l)}</p>
        <p className="small"><Link href={`/homes/${l.id}`}><strong>{l.address}</strong></Link>, {l.city}</p>
        <p className="small muted">
          {homeFacts(l, "ac")}
        </p>
        {showing?.close_reason && (
          <p className="small">
            {CLOSE_REASON_MESSAGE[showing.close_reason]}
            {showing.response_note && <><br /><span className="muted">Marion:</span> {showing.response_note}</>}
          </p>
        )}
        {showing && !showing.close_reason && (
          <p className="small">
            <span className="muted">Times:</span> {showing.preferred_times}
            {showing.note && <><br /><span className="muted">Note:</span> {showing.note}</>}
          </p>
        )}
        {/* Remove from cart stays at the bottom; Request showing sits above the price. */}
        {!isAgent && deliveryId != null && status !== "removed" && (
          <div className={styles.thumbActions}>
            <RemoveFromCart deliveryId={deliveryId} address={l.address} />
          </div>
        )}
      </div>
    </li>
  );
}
