import { allCompanies } from "@/lib/companies";
import { SITE_NAME, UPDATED_LABEL, absolute, describe } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const lines = allCompanies().map((company) => [
    `- ${company.name}`,
    company.sector,
    company.area,
    company.founded ? `founded ${company.founded}` : "",
    describe(company),
    company.website,
    company.careersUrl ? `careers: ${company.careersUrl}` : "",
    absolute(`/company/${company.slug}`),
  ].filter(Boolean).join(" | "));
  const body = `# ${SITE_NAME}: full directory\n\nEvery startup on the map (${lines.length}), updated ${UPDATED_LABEL}. Format: name | sector | neighbourhood | founded | what they do | website | careers | profile.\n\n${lines.join("\n")}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
