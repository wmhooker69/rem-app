import { Suspense } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser, isConfigured } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import type { SearchCriteria } from "@/lib/types";
import type { HomesResponse } from "@/lib/homes";
import { SetupNotice } from "@/components/SetupNotice";
import { PauseToggle } from "./PauseToggle";
import { HomeBoard } from "./HomeBoard";
import DashboardLoading from "./loading";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "My homes · REM" };

export default function DashboardPage() {
  return (
    <div className="container">
      <Suspense fallback={<DashboardLoading />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

/**
 * Server-side call to our own GET /api/homes. A server has no "current page"
 * to resolve "/api/homes" against, so the address is built from the request,
 * and the login cookie is passed along so the API knows who is asking.
 */
async function getHomes(): Promise<HomesResponse> {
  const h = await headers();
  const host = h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? "http";
  const res = await fetch(`${protocol}://${host}/api/homes`, {
    headers: { cookie: h.get("cookie") ?? "" },
    cache: "no-store",
  });
  // A wrong address returns an HTML error page, not JSON, so don't assume JSON.
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.error ?? `Couldn't load your homes (status ${res.status})`);
  return body as HomesResponse;
}

async function Dashboard() {
  if (!isConfigured()) return <SetupNotice />;
  const user = await requireUser();
  if (user.role === "agent") redirect("/agent");

  const supabase = await createUserClient();
  const { data: criteria } = await supabase
    .from("search_criteria")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle<SearchCriteria>();
  if (!criteria) redirect("/criteria");

  const { data: counts } = await supabase
    .rpc("my_match_counts")
    .single<{ total: number; unsent: number }>();

  const firstName = user.fullName?.split(" ")[0];

  return (
    <>
      <div className={styles.top}>
        <div>
          <h1>{firstName ? `${firstName}'s homes` : "Your homes"}</h1>
          <p className="muted">
            {counts?.total ?? 0} homes match your search · {counts?.unsent ?? 0} still
            to come · <Link href="/criteria">Edit search</Link>
          </p>
        </div>
        <div className={styles.topActions}>
          <Link href="/homes/add" className="btn btn-outline">+ Add a home</Link>
          <PauseToggle paused={criteria.pushes_paused} />
        </div>
      </div>

      {counts && counts.unsent === 0 && !criteria.pushes_paused && (
        <p className="notice">
          You&apos;ve seen every home that matches right now. New listings will
          show up as they come in, or <Link href="/criteria">widen your search</Link>.
        </p>
      )}

      {/* Rendered on the server from GET /api/homes; the browser does no fetching. */}
      <HomeBoard {...await getHomes()} />
    </>
  );
}
