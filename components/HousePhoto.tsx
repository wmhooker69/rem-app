// Palette-matched variations, picked from each listing's stored hue.
const WALLS = ["#efe6d2", "#e6dcc6", "#f4efe4", "#d9cdb3", "#ece2cc"];
const ROOFS = ["#1a1a1c", "#2b2723", "#3a332a", "#1f1d1b"];
const SKIES = [
  ["#1b1f2a", "#5a4a35"],
  ["#14161c", "#6b5532"],
  ["#232020", "#7a6138"],
];

/** A simple drawn house at dusk, standing in for real listing photos. */
export function HousePhoto({ hue, label }: { hue: number; label: string }) {
  const wall = WALLS[hue % WALLS.length];
  const roof = ROOFS[hue % ROOFS.length];
  const [skyTop, skyBottom] = SKIES[hue % SKIES.length];
  const id = `sky-${hue}`;
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label={label} style={{ display: "block", width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyBottom} />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id})`} />
      <rect y="140" width="320" height="40" fill="#2c2a22" />
      <polygon points="90,90 160,40 230,90" fill={roof} stroke="#d9aa2b" strokeWidth="2" />
      <rect x="100" y="88" width="120" height="62" fill={wall} />
      <rect x="148" y="112" width="24" height="38" fill={roof} />
      <rect x="112" y="102" width="22" height="18" fill="#f0cc5c" />
      <rect x="186" y="102" width="22" height="18" fill="#f0cc5c" />
      <rect x="0" y="149" width="320" height="2" fill="#d9aa2b" opacity="0.6" />
    </svg>
  );
}
