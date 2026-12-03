import type { Metadata } from "next";
import { SignupForm } from "./SignupForm";
import styles from "@/components/AuthForm.module.css";

export const metadata: Metadata = { title: "Create your free account · REM" };

export default function SignupPage() {
  return (
    <div className={`container narrow ${styles.wrap}`}>
      <h1>Start your home search</h1>
      <p className="muted">
        Free, no obligation. Next you&apos;ll tell Marion what you&apos;re looking for.
      </p>
      <SignupForm />
    </div>
  );
}
