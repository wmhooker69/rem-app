import { ImageResponse } from "next/og";
import { getListingPreview } from "@/lib/listing-preview";
import { homeFacts, homePlace, priceOrNote } from "@/lib/format";

// One image per home, at the size Facebook, LinkedIn, Slack and iMessage expect.
export const alt = "A home for sale, shared from Real Estate by Marion";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Same palette as components/HousePhoto.tsx, picked by the listing's hue.
const WALLS = ["#efe6d2", "#e6dcc6", "#f4efe4", "#d9cdb3", "#ece2cc"];
const ROOFS = ["#1a1a1c", "#2b2723", "#3a332a", "#1f1d1b"];
const SKIES = [
  ["#1b1f2a", "#5a4a35"],
  ["#14161c", "#6b5532"],
  ["#232020", "#7a6138"],
];
const GOLD = "#d9aa2b";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const home = await getListingPreview(Number(id));
  const hue = home?.photo_hue ?? 0;
  const wall = WALLS[hue % WALLS.length];
  const roof = ROOFS[hue % ROOFS.length];
  const [skyTop, skyBottom] = SKIES[hue % SKIES.length];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0c0c0d", color: "#fff" }}>
        {/* The drawn house at dusk */}
        <div style={{ width: 600, height: 630, display: "flex", background: `linear-gradient(180deg, ${skyTop}, ${skyBottom})` }}>
          <svg width="600" height="630" viewBox="0 0 320 336">
            <rect y="270" width="320" height="66" fill="#2c2a22" />
            <polygon points="70,175 160,105 250,175" fill={roof} stroke={GOLD} strokeWidth="3" />
            <rect x="83" y="172" width="154" height="100" fill={wall} />
            <rect x="145" y="212" width="30" height="60" fill={roof} />
            <rect x="99" y="192" width="30" height="24" fill="#f0cc5c" />
            <rect x="191" y="192" width="30" height="24" fill="#f0cc5c" />
            <rect y="270" width="320" height="3" fill={GOLD} opacity="0.7" />
          </svg>
        </div>

        {/* The facts */}
        <div
          style={{
            width: 600,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "56px 56px 48px",
            borderLeft: `8px solid ${GOLD}`,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 22, letterSpacing: 4, color: GOLD, textTransform: "uppercase" }}>
              {home ? homePlace(home) : "Fayetteville, NC"}
            </div>
            <div style={{ fontSize: home ? 52 : 60, fontWeight: 700, marginTop: 20, lineHeight: 1.1 }}>
              {home ? home.address : "Your next home, delivered five at a time"}
            </div>
            {home && (
              <div style={{ fontSize: 76, fontWeight: 700, color: GOLD, marginTop: 20 }}>
                {priceOrNote(home)}
              </div>
            )}
            {home && (
              // The image renderer collapses repeated spaces, so each fact gets its own box and a real gap.
              <div style={{ display: "flex", gap: 28, fontSize: 30, marginTop: 24, color: "#e9e4d8" }}>
                {homeFacts(home, "ac").split(" · ").map((fact) => (
                  <div key={fact}>{fact}</div>
                ))}
              </div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 40, color: GOLD, fontStyle: "italic" }}>Marion Hooker</div>
            <div style={{ fontSize: 20, letterSpacing: 4, color: "#e9e4d8", marginTop: 4 }}>
              REAL ESTATE BY MARION
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
