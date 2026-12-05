"use client";

import { useActionState } from "react";
import Link from "next/link";
import { logIn, type LoginField, type LoginState } from "../auth/actions";
import { FieldError } from "@/components/FieldError";
import styles from "@/components/AuthForm.module.css";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(logIn, {});

  const errors = state.fieldErrors ?? {};
  const errorCount = Object.keys(errors).length;
  /** Ties a field to its inline error for screen readers. */
  const invalid = (field: LoginField) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {};

  return (
    <form action={action} className={`card ${styles.form}`} noValidate>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required
          defaultValue={state.values?.email} {...invalid("email")} />
        <FieldError field="email" message={errors.email} />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required
          {...invalid("password")} />
        <FieldError field="password" message={errors.password} />
      </div>
      {errorCount > 0 && (
        <p className="error" role="alert">
          {errorCount === 1 ? "Please fix the highlighted field above." : `Please fix the ${errorCount} highlighted fields above.`}
        </p>
      )}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </button>
      <p className="small">
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      <p className="small muted">
        New here? <Link href="/signup">Create a free account</Link>
      </p>
    </form>
  );
}
