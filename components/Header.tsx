import Link from "next/link";
import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.mark}>REM</span>
          <span className={styles.name}>Real Estate by Marion</span>
        </Link>
        <nav className={styles.nav} aria-label="Main">
          <Link href="/login">Log in</Link>
          <Link href="/signup" className="btn">
            Get started
          </Link>
        </nav>
      </div>
    </header>
  );
}
