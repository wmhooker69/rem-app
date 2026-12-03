"use client";

import { useActionState } from "react";
import Link from "next/link";
import { logIn, type FormState } from "../auth/actions";
import styles from "@/components/AuthForm.module.css";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(logIn, {});

  return (
    <form action={action} className={`card ${styles.form}`} noValidate>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </button>
      <p className="small muted">
        New here? <Link href="/signup">Create a free account</Link>
      </p>
    </form>
  );
}
