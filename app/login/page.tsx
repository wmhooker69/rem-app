import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import styles from "@/components/AuthForm.module.css";

export const metadata: Metadata = { title: "Log in · REM" };

export default function LoginPage() {
  return (
    <div className={`container narrow ${styles.wrap}`}>
      <h1>Welcome back</h1>
      <p className="muted">Log in to see today&apos;s homes.</p>
      <LoginForm />
    </div>
  );
}
