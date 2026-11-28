import { allCompanies } from "@/lib/companies";
import { absolute } from "@/lib/seo";

export const dynamic = "force-static";

// Quote every cell; neutralise leading = + - @ so spreadsheet apps never run a cell as a formula.
const cell = (value: unknown) => {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export function GET() {
  const header = ["name", "sector", "area", "founded", "tagline", "description", "website", "careers", "funding", "founders", "incubator", "lat", "lng", "profile"];
  const rows = allCompanies().map((c) => [c.name, c.sector, c.area, c.founded, c.tagline, c.description, c.website, c.careersUrl, c.funding, c.founders, c.incubator, c.lat, c.lng, absolute(`/company/${c.slug}`)].map(cell).join(","));
  return new Response([header.join(","), ...rows].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="chennai-startups.csv"' },
  });
}
