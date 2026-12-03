import styles from "./dashboard.module.css";

/** Shown while the home list loads: placeholder cards shaped like the real ones. */
export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="small muted">Loading your homes…</p>
      <span className={styles.skeleton} style={{ width: 260, height: 40, marginTop: 8 }} />
      <span className={styles.skeleton} style={{ width: 360, height: 20, marginTop: 8 }} />
      <ul className={styles.grid} style={{ marginTop: 32 }}>
        {[0, 1, 2].map((i) => (
          <li key={i} className={`card ${styles.home}`}>
            <span className={styles.skeleton} style={{ aspectRatio: "16 / 9", borderRadius: 0 }} />
            <div className={styles.body}>
              <span className={styles.skeleton} style={{ width: "45%", height: 28 }} />
              <span className={styles.skeleton} style={{ width: "85%", height: 16 }} />
              <span className={styles.skeleton} style={{ width: "60%", height: 20 }} />
              <span className={styles.skeleton} style={{ width: "100%", height: 40 }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
