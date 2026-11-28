import { allCompanies } from "@/lib/companies";
import { SITE_NAME, UPDATED_LABEL, absolute, sectorList, sectorPath, incubatorList, incubatorPath } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const total = allCompanies().length;
  const body = `# ${SITE_NAME}

> Map and directory of ${total.toLocaleString("en-IN")} startups based in Chennai, India: name, sector, neighbourhood, what they do, website, founders, funding and hiring links. Last updated ${UPDATED_LABEL}.

## Data (free to use with attribution to ${SITE_NAME})
- [All startups as JSON](${absolute("/startups.json")}): one object per company
- [All startups as CSV](${absolute("/startups.csv")})
- [Full directory as plain text](${absolute("/llms-full.txt")}): every startup, one line each
- [Company profile as JSON](${absolute("/api/company/{slug}")}): replace {slug} with the slug from the list

## Pages
- [Map](${absolute("/")}): search with ?q=, filter with ?sector=<sector-slug>&area=<neighbourhood>
- Company profiles: ${absolute("/company/{slug}")}
- [Directory by sector and neighbourhood](${absolute("/startups")})
- [Startups hiring](${absolute("/hiring")})
- [Funded startups](${absolute("/funded")}): venture rounds, angel, grants and listed companies
${incubatorList().map((incubator) => `- [${incubator.title}: ${incubator.count} startups](${absolute(incubatorPath(incubator.slug))})`).join("\n")}
- [Ecosystem in numbers](${absolute("/insights")}): citable statistics
- [Chennai startup news](${absolute("/news")}): refreshed every 30 minutes; JSON at ${absolute("/api/news")}
- [Promote your startup](${absolute("/advertise")}): sponsored slots on the map
${sectorList().map((sector) => `- [${sector.name}: ${sector.count} startups](${absolute(sectorPath(sector.name))})`).join("\n")}

## Notes
- "Hiring" means the company has a careers page; check it for current roles.
- Listings are checked by hand. Companies that shut down or are not in Chennai are removed.
- Corrections: ${absolute("/submit")}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
