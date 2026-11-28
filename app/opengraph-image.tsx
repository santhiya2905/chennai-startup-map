import { ImageResponse } from "next/og";
import { datasetStats } from "@/lib/companies";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Chennai Startup Map";

export default function Image() {
  const { total } = datasetStats();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", gap: 26, padding: 80, background: "linear-gradient(145deg, #0b0610 0%, #160c1e 55%, #24112f 100%)", color: "#f2ebf7" }}>
        <div style={{ width: 84, height: 84, borderRadius: "26px 26px 26px 8px", background: "#9665bd", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 50, color: "#fff" }}>C</div>
        <div style={{ fontSize: 104, fontWeight: 800, letterSpacing: -4, lineHeight: 1 }}>Chennai Startup Map</div>
        <div style={{ display: "flex", fontSize: 40, color: "#d2d5d2" }}>{`${total.toLocaleString("en-IN")} startups on one map. Find who's building, and who's hiring.`}</div>
      </div>
    ),
    size,
  );
}
