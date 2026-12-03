import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser, isConfigured } from "@/lib/auth";
import { createUserClient } from "@/lib/supabase/server";
import type { SearchCriteria } from "@/lib/types";
import { CriteriaForm, type AreaOptions } from "./CriteriaForm";
import { SetupNotice } from "@/components/SetupNotice";

export const metadata: Metadata = { title: "Your home search · REM" };

export default function CriteriaPage() {
  return (
    <div className="container" style={{ maxWidth: 760 }}>
      <h1>What home are you looking for?</h1>
      <p className="muted">
        Fill in what matters and leave the rest blank. You can change this anytime.
      </p>
      <Suspense fallback={<p className="muted">Loading your search…</p>}>
        <CriteriaSection />
      </Suspense>
    </div>
  );
}

async function CriteriaSection() {
  if (!isConfigured()) return <SetupNotice />;
  const user = await requireUser();
  if (user.role === "agent") redirect("/agent");

  const supabase = await createUserClient();
  const [{ data: criteria }, { data: areas }] = await Promise.all([
    supabase.from("search_criteria").select("*").eq("user_id", user.id).maybeSingle(),
    // Only Marion's listings: homes buyers added themselves aren't searchable areas.
    supabase.from("listings").select("state, city, neighborhood").eq("status", "active").is("added_by", null),
  ]);

  // Build "state → city → neighborhoods" for the pick lists.
  const options: AreaOptions = {};
  for (const a of areas ?? []) {
    options[a.state] ??= {};
    options[a.state][a.city] ??= [];
    if (a.neighborhood && !options[a.state][a.city].includes(a.neighborhood)) {
      options[a.state][a.city].push(a.neighborhood);
    }
  }

  return <CriteriaForm initial={criteria as SearchCriteria | null} areas={options} />;
}
