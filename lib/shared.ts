// Client-safe types and helpers shared by the map, list and company pages.

export const SECTORS = [
  { name: "AI & Data", color: "#6D4AFF" },
  { name: "SaaS & Enterprise", color: "#2463EB" },
  { name: "Fintech", color: "#0E9F6E" },
  { name: "Healthtech & Biotech", color: "#E0457B" },
  { name: "Edtech", color: "#F08C00" },
  { name: "Climate & Energy", color: "#4D9A2A" },
  { name: "Mobility & EV", color: "#0891B2" },
  { name: "Logistics & Supply Chain", color: "#8A6A3B" },
  { name: "Deeptech & Hardware", color: "#C2410C" },
  { name: "Space & Defence", color: "#1E3A8A" },
  { name: "Agritech & Food", color: "#7C9A12" },
  { name: "Consumer & D2C", color: "#C026D3" },
  { name: "Media, Gaming & Content", color: "#B91C1C" },
  { name: "Proptech & Construction", color: "#64748B" },
  { name: "Cybersecurity", color: "#0F766E" },
  { name: "Developer Tools", color: "#4338CA" },
  { name: "HR & Work", color: "#A16207" },
  { name: "Travel & Hospitality", color: "#0284C7" },
  { name: "Social Impact", color: "#9F1239" },
] as const;

export type SectorName = (typeof SECTORS)[number]["name"];

export const sectorColor = (sector: string) => SECTORS.find((item) => item.name === sector)?.color ?? "#64748B";

export const slugifySector = (sector: string) =>
  sector.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Everything the map and list need, kept small because it ships in the page. */
export type CompanySummary = {
  slug: string;
  name: string;
  blurb: string;
  sector: string;
  tags: string[];
  area: string;
  lat: number | null;
  lng: number | null;
  logo: string;
  founded: number | null;
  funded: boolean;
  hiring: boolean;
  scaleup: boolean;
  incubator: string;
  careersUrl: string;
  rank: number;
};

/** Full record, loaded on demand for the detail view and rendered on company pages. */
export type CompanyDetail = CompanySummary & {
  legalName: string;
  tagline: string;
  description: string;
  website: string;
  founders: string;
  teamSize: string;
  funding: string;
  hiringNote: string;
  sources: { url: string; label: string }[];
};

export type Filters = {
  q: string;
  sector: string;
  area: string;
  hiring: boolean;
  funded: boolean;
  incubated: boolean;
  scaleup: boolean;
};

export const EMPTY_FILTERS: Filters = { q: "", sector: "", area: "", hiring: false, funded: false, incubated: false, scaleup: false };

const fold = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

export type SearchIndex = Map<string, { name: string; text: string }>;

export function buildSearchIndex(companies: CompanySummary[]): SearchIndex {
  return new Map(companies.map((company) => [company.slug, {
    name: fold(company.name),
    text: fold([company.name, company.blurb, company.sector, company.area, company.incubator, ...company.tags].join(" ")),
  }]));
}

/** Every query word must appear somewhere; name matches rank above body matches. Returns null when it doesn't match. */
export function searchScore(index: SearchIndex, slug: string, query: string): number | null {
  const entry = index.get(slug);
  if (!entry) return null;
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;
  let score = 0;
  for (const word of words) {
    if (entry.name.startsWith(word)) score += 30;
    else if (entry.name.includes(` ${word}`)) score += 20;
    else if (entry.name.includes(word)) score += 12;
    else if (entry.text.includes(word)) score += 3;
    else return null;
  }
  return score;
}

export function matchesFilters(company: CompanySummary, filters: Filters, ignore?: "sector" | "area") {
  if (ignore !== "sector" && filters.sector && company.sector !== filters.sector) return false;
  if (ignore !== "area" && filters.area && company.area !== filters.area) return false;
  if (filters.hiring && !company.hiring) return false;
  if (filters.funded && !company.funded) return false;
  if (filters.incubated && !company.incubator) return false;
  if (filters.scaleup && !company.scaleup) return false;
  return true;
}

export type View = "map" | "grid";

export function filtersToSearch(filters: Filters, selected: string | null, view: View = "map") {
  const params = new URLSearchParams();
  if (view === "grid") params.set("view", "grid");
  if (filters.q) params.set("q", filters.q);
  if (filters.sector) params.set("sector", slugifySector(filters.sector));
  if (filters.area) params.set("area", filters.area);
  for (const flag of ["hiring", "funded", "incubated", "scaleup"] as const) if (filters[flag]) params.set(flag, "1");
  if (selected) params.set("c", selected);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function filtersFromSearch(search: string): { filters: Filters; selected: string | null; view: View } {
  const params = new URLSearchParams(search);
  const sectorSlug = params.get("sector") ?? "";
  return {
    filters: {
      q: params.get("q") ?? "",
      sector: SECTORS.find((item) => slugifySector(item.name) === sectorSlug)?.name ?? "",
      area: params.get("area") ?? "",
      hiring: params.get("hiring") === "1",
      funded: params.get("funded") === "1",
      incubated: params.get("incubated") === "1",
      scaleup: params.get("scaleup") === "1",
    },
    selected: params.get("c"),
    view: params.get("view") === "grid" ? "grid" : "map",
  };
}

export const initialOf = (name: string) => (name.match(/[A-Za-z0-9]/)?.[0] ?? "?").toUpperCase();

export const formatCount = (value: number) => value.toLocaleString("en-IN");
