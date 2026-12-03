import Link from "next/link";

export default function LinkExpired() {
  return (
    <div className="container narrow stack">
      <h1>That link didn&apos;t work</h1>
      <p className="muted">
        Confirmation links can only be used once and expire after a while. If
        you already confirmed, just log in. Otherwise, sign up again to get a
        fresh link.
      </p>
      <p>
        <Link href="/login" className="btn">Log in</Link>
      </p>
    </div>
  );
}
