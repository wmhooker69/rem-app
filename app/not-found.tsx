import Link from "next/link";

/** Shown for any address that doesn't exist, or a home this buyer can't see. */
export default function NotFound() {
  return (
    <div className="container narrow">
      <div className="card stack" style={{ textAlign: "center", borderTop: "4px solid var(--accent)" }}>
        <p className="small" style={{ color: "var(--accent-deep)", fontWeight: 700, letterSpacing: "0.12em" }}>
          404 · PAGE NOT FOUND
        </p>
        <h1>We couldn&apos;t find that page</h1>
        <p className="muted">
          The link may be mistyped, or the home may no longer be in your list.
        </p>
        <p style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/dashboard" className="btn">New Listings</Link>
          <Link href="/" className="btn btn-quiet">Home page</Link>
        </p>
      </div>
    </div>
  );
}
