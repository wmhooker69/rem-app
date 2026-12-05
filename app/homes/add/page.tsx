import { Suspense } from "react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isConfigured, requireUser } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import { homeFacts, homePlace, priceOrNote } from "@/lib/format";
import type { ListingMatch } from "@/lib/types";
import { HousePhoto } from "@/components/HousePhoto";
import { SetupNotice } from "@/components/SetupNotice";
import { AddListingButton } from "./AddListingButton";
import { OwnHomeForm } from "./OwnHomeForm";
import styles from "./add.module.css";

export const metadata: Metadata = { title: "Add a home · REM" };

const LIMIT = 20;

export default function AddHomePage({ searchParams }: PageProps<"/homes/add">) {
  return (
    <div className="container">
      <p className="small"><Link href="/dashboard">← Back to New Listings</Link></p>
      <h1 style={{ marginTop: 8 }}>Add a home</h1>
      <p className={`muted ${styles.intro}`}>
        Saw a home you like? Find it in Marion&apos;s listings, or add it yourself if it isn&apos;t
        there. It joins your homes, so you can favorite it or request a showing, and Marion is told.
      </p>
      <Suspense fallback={<p className="muted" aria-busy="true" style={{ marginTop: 24 }}>Loading…</p>}>
        <AddHome searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function AddHome({ searchParams }: Pick<PageProps<"/homes/add">, "searchParams">) {
  if (!isConfigured()) return <SetupNotice />;
  const user = await requireUser();
  if (user.role === "agent") redirect("/agent");

  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 100) ?? "";

  const supabase = await createUserClient();
  const [{ data: criteria }, found] = await Promise.all([
    supabase.from("search_criteria").select("state").eq("user_id", user.id).maybeSingle<{ state: string }>(),
    q.length >= 2
      ? supabase.rpc("find_listings", { p_query: q, p_limit: LIMIT })
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (found.error) throw new Error(`Couldn't search listings: ${found.error.message}`);
  const results = (found.data ?? []) as ListingMatch[];

  return (
    <>
      <Form action="/homes/add" className={styles.search} role="search">
        <label htmlFor="q" className="visually-hidden">Address, street, neighborhood or city</label>
        <input id="q" name="q" type="search" defaultValue={q} autoComplete="off"
          placeholder="Address, street, neighborhood or city, e.g. 2616 Bragg Rd" />
        <button className="btn">Search listings</button>
      </Form>

      {q.length === 1 && <p className="muted" style={{ marginTop: 16 }}>Type at least 2 letters.</p>}

      {q.length >= 2 && (
        <section aria-labelledby="results-title">
          <h2 id="results-title" className={styles.sectionTitle}>
            {results.length === 0
              ? `No listings match “${q}”`
              : `${results.length === LIMIT ? `First ${LIMIT}` : results.length} listing${results.length === 1 ? "" : "s"} matching “${q}”`}
          </h2>
          {results.length === 0 ? (
            <p className="muted">
              Check the spelling or try just the street name. If it&apos;s not one of Marion&apos;s
              listings, add it yourself below.
            </p>
          ) : (
            <>
              {results.length === LIMIT && <p className="small muted">Add more words to narrow it down.</p>}
              <ul className={styles.results}>
                {results.map((home) => (
                  <li key={home.id} className={`card ${styles.result}`}>
                    <div className={styles.thumb}><HousePhoto hue={home.photo_hue} label="" /></div>
                    <div>
                      <p className={styles.price}>{priceOrNote(home)}</p>
                      <p><strong>{home.address}</strong></p>
                      <p className="small muted">{homePlace(home)} · {homeFacts(home)}</p>
                    </div>
                    {home.in_my_homes ? (
                      <p className={styles.inHomes}>
                        ✓ In your homes<br />
                        <Link href={`/homes/${home.id}`}>View →</Link>
                      </p>
                    ) : (
                      <AddListingButton listingId={home.id} address={home.address} />
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <section aria-labelledby="own-title">
        <h2 id="own-title" className={styles.sectionTitle}>Not in Marion&apos;s listings? Add it yourself</h2>
        <p className="muted">
          Only the address, city and state are needed. Only you and Marion will see it.
        </p>
        <OwnHomeForm
          suggestedAddress={results.length === 0 && /\d/.test(q) ? q : undefined}
          defaultState={criteria?.state ?? "NC"}
        />
      </section>
    </>
  );
}
