import { ImageResponse } from "next/og";
import { getCompany } from "@/lib/companies";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Startup profile on Chennai Startup Map";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const company = getCompany((await params).slug);
  const name = company?.name ?? "Chennai Startup Map";
  const line = company ? (company.tagline || company.blurb || `${company.sector} startup`) : "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "linear-gradient(145deg, #0b0610 0%, #160c1e 55%, #24112f 100%)", color: "#f2ebf7" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 30 }}>
          <div style={{ width: 52, height: 52, borderRadius: "16px 16px 16px 5px", background: "#9665bd", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 30, color: "#fff" }}>C</div>
          <span style={{ fontWeight: 700 }}>Chennai</span><span style={{ marginLeft: -8 }}>Startup Map</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {company && <div style={{ fontSize: 26, letterSpacing: 4, color: "#ad7bd1", textTransform: "uppercase", fontWeight: 800 }}>{company.sector}</div>}
          <div style={{ fontSize: name.length > 24 ? 76 : 96, fontWeight: 800, letterSpacing: -3, lineHeight: 1 }}>{name}</div>
          {line && <div style={{ fontSize: 34, color: "#d2d5d2", maxWidth: 1000, lineHeight: 1.3 }}>{line.length > 110 ? `${line.slice(0, 107)}…` : line}</div>}
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#a397ad" }}>{company ? `⌖ ${company.area}, Chennai` : ""}</div>
      </div>
    ),
    size,
  );
}
