import styles from "./home.module.css";

/** Shown instantly while a home's details load; shaped like the real page. */
export default function LoadingHome() {
  return (
    <div className="container" aria-busy="true" aria-live="polite">
      <p className="small muted">Loading home…</p>
      <div className={styles.layout}>
        <div className={`${styles.photo} ${styles.skeleton}`} style={{ aspectRatio: "16 / 9" }} />
        <div className={styles.info}>
          <span className={styles.skeleton} style={{ width: "40%", height: 16 }} />
          <span className={styles.skeleton} style={{ width: "75%", height: 40 }} />
          <span className={styles.skeleton} style={{ width: "35%", height: 40 }} />
          <span className={styles.skeleton} style={{ width: "100%", height: 120 }} />
          <span className={styles.skeleton} style={{ width: "90%", height: 48 }} />
        </div>
      </div>
    </div>
  );
}
