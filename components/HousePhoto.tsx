/** A simple drawn house, tinted per listing, standing in for real photos. */
export function HousePhoto({ hue, label }: { hue: number; label: string }) {
  const wall = `hsl(${hue} 35% 78%)`;
  const roof = `hsl(${hue} 30% 38%)`;
  const sky = `hsl(${(hue + 180) % 360} 40% 93%)`;
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label={label} style={{ display: "block", width: "100%", height: "auto" }}>
      <rect width="320" height="180" fill={sky} />
      <rect y="140" width="320" height="40" fill="hsl(100 25% 70%)" />
      <polygon points="90,90 160,40 230,90" fill={roof} />
      <rect x="100" y="88" width="120" height="62" fill={wall} />
      <rect x="148" y="112" width="24" height="38" fill={roof} />
      <rect x="112" y="102" width="22" height="18" fill="#fff" opacity="0.85" />
      <rect x="186" y="102" width="22" height="18" fill="#fff" opacity="0.85" />
    </svg>
  );
}
