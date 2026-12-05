"use server";

import { redirect } from "next/navigation";
import { createAdminClient, createUserClient } from "@/lib/supabase/server";

export type FormState = { error?: string; message?: string };

export type SignupField = "full_name" | "email" | "phone" | "password";

export type SignupState = FormState & {
  fieldErrors?: Partial<Record<SignupField, string>>;
  /** What was typed, so it survives a failed attempt. The password is never sent back. */
  values?: Partial<Record<Exclude<SignupField, "password">, string>>;
};

/** Creates a free client account. Supabase emails a confirmation link. */
export async function signUp(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const values = { full_name: fullName, email, phone };

  const fieldErrors: SignupState["fieldErrors"] = {};
  if (!fullName) fieldErrors.full_name = "Please add your name.";
  if (!email) fieldErrors.email = "Please add your email.";
  else if (!isEmail(email)) fieldErrors.email = "That doesn't look like an email address, like name@example.com.";
  if (!phone) fieldErrors.phone = "Please add a phone number so Marion can reach you.";
  else if (!isUsPhone(phone)) fieldErrors.phone = "Use a 10-digit phone number, like 910-555-0123.";
  if (!password) fieldErrors.password = "Please choose a password.";
  else if (password.length < 8) fieldErrors.password = `Use at least 8 characters (this one has ${password.length}).`;
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm`,
    },
  });
  if (error) {
    if (/already registered|already exists/i.test(error.message)) {
      return { fieldErrors: { email: "There's already an account with this email. Try logging in." }, values };
    }
    if (/password/i.test(error.message)) return { fieldErrors: { password: error.message }, values };
    return { error: error.message, values };
  }

  // If email confirmation is off in Supabase, the user is already logged in.
  if (data.session) redirect("/criteria");
  return {
    message: `Almost done! We sent a confirmation link to ${email}. Click it to finish creating your account.`,
  };
}

function isEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** 10 digits, or 11 starting with 1; any spaces, dashes, dots or parentheses. */
function isUsPhone(phone: string): boolean {
  if (/[^\d\s().+-]/.test(phone)) return false;
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 || (digits.length === 11 && digits.startsWith("1"));
}

/** Just the 10 significant digits, so "(910) 555-0123" and "910-555-0123" compare equal. */
function phoneDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.length === 11 && d.startsWith("1") ? d.slice(1) : d;
}

export type ResetField = "phone" | "password" | "confirm";

export type ResetState = FormState & {
  fieldErrors?: Partial<Record<ResetField, string>>;
  /** The phone, so it survives a failed attempt. Passwords are never sent back. */
  values?: { phone?: string };
};

/**
 * Resets a password given only the account's phone number. The phone is the
 * lookup key, and whoever enters it sets a new password straight away — so this
 * is only as safe as the phone number is private. Runs on the server with the
 * admin client; the secret key never reaches the browser.
 */
export async function resetPasswordByPhone(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const values = { phone };

  const fieldErrors: ResetState["fieldErrors"] = {};
  if (!phone) fieldErrors.phone = "Please enter your phone number.";
  else if (!isUsPhone(phone)) fieldErrors.phone = "Use a 10-digit phone number, like 910-555-0123.";
  if (!password) fieldErrors.password = "Please choose a new password.";
  else if (password.length < 8) fieldErrors.password = `Use at least 8 characters (this one has ${password.length}).`;
  if (!confirm) fieldErrors.confirm = "Please re-enter the new password.";
  else if (confirm !== password) fieldErrors.confirm = "The two passwords don't match.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const digits = phoneDigits(phone);
  const admin = createAdminClient();
  const { data: profiles, error } = await admin.from("profiles").select("id, phone");
  if (error) return { error: "Something went wrong. Please try again.", values };

  const matches = (profiles ?? []).filter((p) => p.phone && phoneDigits(p.phone) === digits);
  if (matches.length === 0) {
    return { fieldErrors: { phone: "We couldn't find an account with that phone number." }, values };
  }
  if (matches.length > 1) {
    // Shared number: we can't tell the accounts apart, so don't touch any of them.
    return { error: "More than one account uses that number. Please contact Marion to reset it.", values };
  }

  const { error: updateError } = await admin.auth.admin.updateUserById(matches[0].id, { password });
  if (updateError) return { error: "Couldn't reset the password. Please try again.", values };

  redirect("/login?reset=1");
}

export type LoginField = "email" | "password";

export type LoginState = FormState & {
  fieldErrors?: Partial<Record<LoginField, string>>;
  /** The email, so it survives a failed attempt. The password is never sent back. */
  values?: { email?: string };
};

/** Logs in and sends each person to the right starting page. */
export async function logIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const values = { email };

  const fieldErrors: LoginState["fieldErrors"] = {};
  if (!email) fieldErrors.email = "Please enter your email.";
  else if (!isEmail(email)) fieldErrors.email = "That doesn't look like an email address, like name@example.com.";
  if (!password) fieldErrors.password = "Please enter your password.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const supabase = await createUserClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        error: "Please confirm your email first: click the link we sent when you signed up.",
        values,
      };
    }
    // One message for both cases, so the form doesn't reveal which emails have accounts.
    return { error: "That email and password don't match. Please try again.", values };
  }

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
