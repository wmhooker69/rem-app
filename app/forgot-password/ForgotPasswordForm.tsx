"use client";

import { useActionState } from "react";
import Link from "next/link";
import { resetPasswordByPhone, type ResetField, type ResetState } from "../auth/actions";
import { FieldError } from "@/components/FieldError";
import styles from "@/components/AuthForm.module.css";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPasswordByPhone, {});

  const errors = state.fieldErrors ?? {};
  const errorCount = Object.keys(errors).length;
  const invalid = (field: ResetField) =>
    errors[field] ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {};

  return (
    <form action={action} className={`card ${styles.form}`} noValidate>
      <div className="field">
        <label htmlFor="phone">Phone number</label>
        <input id="phone" name="phone" type="tel" autoComplete="tel" required inputMode="tel"
          placeholder="910-555-0123" defaultValue={state.values?.phone} {...invalid("phone")} />
        <FieldError field="phone" message={errors.phone} />
        <span id="phone-hint" className="hint">The number on your account.</span>
      </div>
      <div className="field">
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required
          aria-describedby="password-hint" {...invalid("password")} />
        <FieldError field="password" message={errors.password} />
        <span id="password-hint" className="hint">At least 8 characters.</span>
      </div>
      <div className="field">
        <label htmlFor="confirm">Re-enter new password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required
          {...invalid("confirm")} />
        <FieldError field="confirm" message={errors.confirm} />
      </div>
      {errorCount > 0 && (
        <p className="error" role="alert">
          {errorCount === 1 ? "Please fix the highlighted field above." : `Please fix the ${errorCount} highlighted fields above.`}
        </p>
      )}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>
        {pending ? "Resetting…" : "Reset password"}
      </button>
      <p className="small muted">
        Remembered it? <Link href="/login">Back to log in</Link>
      </p>
    </form>
  );
}
