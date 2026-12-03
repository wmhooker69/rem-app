"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUp, type SignupField, type SignupState } from "../auth/actions";
import styles from "@/components/AuthForm.module.css";

export function SignupForm() {
  const [state, action, pending] = useActionState<SignupState, FormData>(signUp, {});

  if (state.message) {
    return <p className="notice" role="status">{state.message}</p>;
  }

  const errors = state.fieldErrors ?? {};
  const errorCount = Object.keys(errors).length;
  /** Ties a field to its hint and inline error for screen readers. */
  const describe = (field: SignupField, hint?: boolean) => {
    const ids = [hint && `${field}-hint`, errors[field] && `${field}-error`].filter(Boolean).join(" ");
    return {
      ...(ids ? { "aria-describedby": ids } : {}),
      ...(errors[field] ? { "aria-invalid": true } : {}),
    };
  };

  return (
    <form action={action} className={`card ${styles.form}`} noValidate>
      <div className="field">
        <label htmlFor="full_name">Your name</label>
        <input id="full_name" name="full_name" autoComplete="name" required
          defaultValue={state.values?.full_name} {...describe("full_name")} />
        <FieldError field="full_name" message={errors.full_name} />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required
          defaultValue={state.values?.email} {...describe("email")} />
        <FieldError field="email" message={errors.email} />
      </div>
      <div className="field">
        <label htmlFor="phone">Phone</label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" required
          defaultValue={state.values?.phone} {...describe("phone", true)} />
        <FieldError field="phone" message={errors.phone} />
        <span id="phone-hint" className="hint">So Marion can call to set up showings.</span>
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required
          {...describe("password", true)} />
        <FieldError field="password" message={errors.password} />
        <span id="password-hint" className="hint">At least 8 characters.</span>
      </div>
      {errorCount > 0 && (
        <p className="error" role="alert">
          {errorCount === 1 ? "Please fix the highlighted field above." : `Please fix the ${errorCount} highlighted fields above.`}
        </p>
      )}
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

function FieldError({ field, message }: { field: SignupField; message?: string }) {
  if (!message) return null;
  return (
    <span id={`${field}-error`} className="field-error">
      {message}
    </span>
  );
}
