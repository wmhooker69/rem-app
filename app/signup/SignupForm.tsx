"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUp, type FormState } from "../auth/actions";
import styles from "@/components/AuthForm.module.css";

export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signUp, {});

  if (state.message) {
    return <p className="notice" role="status">{state.message}</p>;
  }

  return (
    <form action={action} className={`card ${styles.form}`} noValidate>
      <div className="field">
        <label htmlFor="full_name">Your name</label>
        <input id="full_name" name="full_name" autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="phone">Phone <span className="muted">(optional)</span></label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" />
        <span className="hint">So Marion can call to set up showings.</span>
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <span className="hint">At least 8 characters.</span>
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>
        {pending ? "Creating your account…" : "Create free account"}
      </button>
      <p className="small muted">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </form>
  );
}
