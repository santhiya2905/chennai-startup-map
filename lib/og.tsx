import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** Shared share-image layout for hub pages: big number, title, a few names. */
export function hubImage({ kicker, title, count, names }: { kicker: string; title: string; count: number; names: string[] }) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(145deg, #0b0610 0%, #160c1e 55%, #24112f 100%)", color: "#f2ebf7" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 28 }}>
          <div style={{ width: 50, height: 50, borderRadius: "15px 15px 15px 5px", background: "#9665bd", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 28, color: "#fff" }}>C</div>
          <div style={{ display: "flex" }}>Chennai Startup Map</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, color: "#ad7bd1", textTransform: "uppercase", fontWeight: 800 }}>{kicker}</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
            <div style={{ display: "flex", fontSize: 150, fontWeight: 900, letterSpacing: -6, lineHeight: 1 }}>{String(count)}</div>
            <div style={{ display: "flex", fontSize: 54, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05, maxWidth: 760 }}>{title}</div>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#a397ad" }}>{names.length ? `Including ${names.slice(0, 4).join(", ")}` : "startupschennai.com"}</div>
      </div>
    ),
    OG_SIZE,
  );
}
