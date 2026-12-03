import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { logOut } from "@/app/auth/actions";
import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.mark}>Marion Hooker</span>
          <span className={styles.name}>Real Estate by Marion</span>
        </Link>
        {/* Reading the login cookie happens at request time, so it streams in. */}
        <Suspense fallback={<nav className={styles.nav} aria-label="Main" />}>
          <UserNav />
        </Suspense>
      </div>
    </header>
  );
}

async function UserNav() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <nav className={styles.nav} aria-label="Main">
        <Link href="/login">Log in</Link>
        <Link href="/signup" className="btn">Get started</Link>
      </nav>
    );
  }

  return (
    <nav className={styles.nav} aria-label="Main">
      {user.role === "agent" ? (
        <Link href="/agent">Clients &amp; tasks</Link>
      ) : (
        <>
          <Link href="/dashboard">My homes</Link>
          <Link href="/criteria">My search</Link>
          <Link href={`/folder/${user.id}`}>My folder</Link>
        </>
      )}
      <form action={logOut}>
        <button className="btn btn-quiet">Log out</button>
      </form>
    </nav>
  );
}
