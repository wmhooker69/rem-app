export function SetupNotice() {
  return (
    <div className="notice stack">
      <p><strong>Almost ready.</strong> The database isn&apos;t connected yet.</p>
      <p className="small muted">
        Copy <code>.env.example</code> to <code>.env.local</code>, add your
        Supabase keys, then restart <code>npm run dev</code>. The README has
        step-by-step instructions.
      </p>
    </div>
  );
}
