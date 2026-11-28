import { allCompanies } from "@/lib/companies";
import { OG_SIZE, hubImage } from "@/lib/og";
import { getArea } from "@/lib/seo";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Startups by neighbourhood on Chennai Startup Map";

export default async function Image({ params }: { params: Promise<{ area: string }> }) {
  const area = getArea((await params).area);
  const companies = area ? allCompanies().filter((company) => company.area === area.name) : [];
  const where = !area || area.name === "Greater Chennai" ? "Chennai" : area.name;
  return hubImage({ kicker: "Neighbourhood", title: `startups in ${where}`, count: companies.length, names: companies.slice(0, 4).map((company) => company.name) });
}
