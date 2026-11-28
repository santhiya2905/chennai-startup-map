import { allCompanies } from "@/lib/companies";
import { OG_SIZE, hubImage } from "@/lib/og";
import { getSector } from "@/lib/seo";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Startups by sector on Chennai Startup Map";

export default async function Image({ params }: { params: Promise<{ sector: string }> }) {
  const sector = getSector((await params).sector);
  const companies = sector ? allCompanies().filter((company) => company.sector === sector.name) : [];
  return hubImage({ kicker: "Sector", title: `${sector?.name ?? ""} startups in Chennai`, count: companies.length, names: companies.slice(0, 4).map((company) => company.name) });
}
