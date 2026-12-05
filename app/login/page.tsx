import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import styles from "@/components/AuthForm.module.css";

export const metadata: Metadata = { title: "Log in · REM" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className={`container narrow ${styles.wrap}`}>
      <h1>Welcome back</h1>
      <p className="muted">Log in to see today&apos;s homes.</p>
      <Suspense>
        <ResetNotice searchParams={searchParams} />
      </Suspense>
      <LoginForm />
    </div>
  );
}

/** Shown after a password reset sends the person here with ?reset=1. */
async function ResetNotice({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { reset } = await searchParams;
  if (reset !== "1") return null;
  return (
    <p className="notice" role="status">
      Your password was reset. Log in with your new password.
    </p>
  );
}
