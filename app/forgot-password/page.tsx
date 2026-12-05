import type { Metadata } from "next";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import styles from "@/components/AuthForm.module.css";

export const metadata: Metadata = { title: "Reset password · REM" };

export default function ForgotPasswordPage() {
  return (
    <div className={`container narrow ${styles.wrap}`}>
      <h1>Reset your password</h1>
      <p className="muted">Enter the phone number on your account and choose a new password.</p>
      <ForgotPasswordForm />
    </div>
  );
}
