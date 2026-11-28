import { allCompanies } from "@/lib/companies";
import { UPDATED_AT, absolute } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const startups = allCompanies().map(({ rank: _rank, blurb: _blurb, ...company }) => ({ ...company, url: absolute(`/company/${company.slug}`) }));
  return Response.json({ source: "Chennai Startup Map", license: "CC BY 4.0", updatedAt: UPDATED_AT.toISOString(), count: startups.length, startups });
}
