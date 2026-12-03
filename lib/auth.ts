import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createUserClient } from "./supabase/server";
import type { Role } from "./types";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string | null;
  role: Role;
};

/** True once the Supabase keys are in .env.local. */
export function isConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

/**
 * The logged-in user with their profile, or null.
 * cache() makes repeat calls in one request share a single lookup.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!isConfigured()) return null;
  // Supabase checks the token's expiry against the clock after reading the cookie.
  await io();
  const supabase = await createUserClient();

  // getClaims() verifies the login token instead of trusting the cookie.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", userId)
    .single();
  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    role: profile.role,
  };
});

/** For client-only pages: sends visitors to log in. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** For Marion's pages: anyone who isn't an agent is sent away. */
export async function requireAgent() {
  const user = await requireUser();
  if (user.role !== "agent") redirect("/dashboard");
  return user;
}
