"use server";

import { redirect } from "next/navigation";
import { createUserClient } from "@/lib/supabase/server";

export type FormState = { error?: string; message?: string };

/** Creates a free client account. Supabase emails a confirmation link. */
export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const missing = [];
  if (!fullName) missing.push("your name");
  if (!email) missing.push("email");
  if (!isUsPhone(phone)) missing.push("a 10-digit phone number, like 910-555-0123");
  if (password.length < 8) missing.push("a password of at least 8 characters");
  if (missing.length) return { error: `Please add ${missing.join(", ")}.` };

  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm`,
    },
  });
  if (error) return { error: error.message };

  // If email confirmation is off in Supabase, the user is already logged in.
  if (data.session) redirect("/criteria");
  return {
    message: `Almost done! We sent a confirmation link to ${email}. Click it to finish creating your account.`,
  };
}

/** 10 digits, or 11 starting with 1; any spaces, dashes, dots or parentheses. */
function isUsPhone(phone: string): boolean {
  if (/[^\d\s().+-]/.test(phone)) return false;
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 || (digits.length === 11 && digits.startsWith("1"));
}

/** Logs in and sends each person to the right starting page. */
export async function logIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Please enter your email and password." };

  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "That email and password don't match. Please try again." };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();
  if (profile?.role === "agent") redirect("/agent");

  const { data: criteria } = await supabase
    .from("search_criteria")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  redirect(criteria ? "/dashboard" : "/criteria");
}

export async function logOut() {
  const supabase = await createUserClient();
  await supabase.auth.signOut();
  redirect("/");
}
