// "Listed on Chennai Startup Map" badge that startups embed on their sites (each one links back to their profile).
export const dynamic = "force-static";

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="44" viewBox="0 0 220 44" role="img" aria-label="Listed on Chennai Startup Map">
  <rect width="220" height="44" rx="10" fill="#0b0610"/>
  <rect x=".5" y=".5" width="219" height="43" rx="9.5" fill="none" stroke="#6c4b7e"/>
  <rect x="9" y="8" width="28" height="28" rx="8" fill="#9665bd"/>
  <text x="23" y="28" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="16" font-weight="800" fill="#fff">C</text>
  <text x="47" y="19" font-family="Helvetica, Arial, sans-serif" font-size="9.5" fill="#a397ad" letter-spacing=".4">LISTED ON</text>
  <text x="47" y="33" font-family="Helvetica, Arial, sans-serif" font-size="13.5" font-weight="700" fill="#f2ebf7">Chennai Startup Map</text>
</svg>`;

export function GET() {
  return new Response(SVG, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400, immutable" } });
}
