import "server-only";
import meta from "@/data/meta.json";
import { allCompanies } from "./companies";
import { SECTORS, slugifySector, type CompanyDetail } from "./shared";
import { SITE_URL } from "./site";

export const SITE_NAME = "Chennai Startup Map";
export const UPDATED_AT = new Date(meta.generatedAt);
export const UPDATED_LABEL = UPDATED_AT.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
export const UPDATED_MONTH = UPDATED_AT.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export const absolute = (path: string) => `${SITE_URL}${path}`;
export const slugify = (value: string) =>
  value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const sectorPath = (sector: string) => `/sectors/${slugifySector(sector)}`;
export const areaPath = (area: string) => `/areas/${slugify(area)}`;
export const companyPath = (slug: string) => `/company/${slug}`;

/** Short, factual intro for each sector page. Kept general on purpose: specifics come from the data below it. */
export const SECTOR_INTROS: Record<string, string> = {
  "AI & Data": "Chennai's AI and data startups build machine-learning products, analytics platforms, computer vision and generative-AI tools. Many are spinouts from IIT Madras and its research park in Taramani.",
  "SaaS & Enterprise": "Chennai is one of India's largest SaaS hubs, home to companies such as Zoho, Freshworks and Chargebee, and a long tail of B2B software startups selling to customers worldwide.",
  Fintech: "Fintech startups in Chennai build payments, lending, banking software, insurance and wealth products, often for India's small businesses and the city's large banking-technology talent pool.",
  "Healthtech & Biotech": "Healthtech and biotech startups in Chennai work on medical devices, diagnostics, hospital software, digital health and life-science research, helped by the city's strong hospital network.",
  Edtech: "Chennai's edtech startups build learning platforms, test preparation, skilling and school software for students and working professionals.",
  "Climate & Energy": "Climate and energy startups in Chennai work on batteries, solar, clean energy, recycling, water and waste management.",
  "Mobility & EV": "Chennai is India's automotive capital, and its mobility startups build electric vehicles, EV components, charging and vehicle software.",
  "Logistics & Supply Chain": "Logistics and supply-chain startups in Chennai build software and services for freight, warehousing, last-mile delivery and the city's ports and manufacturing corridors.",
  "Deeptech & Hardware": "Deeptech and hardware startups in Chennai build robotics, drones, IoT devices, semiconductors and industrial technology, many out of IIT Madras labs.",
  "Space & Defence": "Chennai's space and defence startups, including Agnikul, build rockets, satellites, drones and defence technology.",
  "Agritech & Food": "Agritech and food startups in Chennai work on farm technology, supply chains for produce, food brands and food processing.",
  "Consumer & D2C": "Consumer and direct-to-consumer startups in Chennai build brands and apps in fashion, beauty, food, retail and e-commerce.",
  "Media, Gaming & Content": "Media, gaming and content startups in Chennai build games, animation, streaming, creator tools and marketing technology.",
  "Proptech & Construction": "Proptech and construction startups in Chennai build software and materials for real estate, construction, architecture and interiors.",
  Cybersecurity: "Cybersecurity startups in Chennai build security software and services for identity, threat detection, compliance and data protection.",
  "Developer Tools": "Developer-tools startups in Chennai build APIs, low-code platforms and infrastructure software for engineering teams.",
  "HR & Work": "HR and future-of-work startups in Chennai build hiring, payroll, workforce and employee-experience software.",
  "Travel & Hospitality": "Travel and hospitality startups in Chennai build booking, trip-planning and hotel technology.",
  "Social Impact": "Social-impact startups in Chennai build products for rural communities, accessibility and public services.",
};

/** Incubators with their own hub page. `match` is the value of `incubator` on company records. */
export const INCUBATORS = [
  {
    slug: "iit-madras",
    name: "IIT Madras",
    match: "IIT Madras",
    title: "IIT Madras startups",
    intro: "IIT Madras runs one of India's biggest startup ecosystems: the IIT Madras Incubation Cell, IITM Pravartak and the Research Park in Taramani. Its startups are mostly deeptech, from rockets and EV batteries to medical devices, AI and industrial hardware.",
    url: "https://incubation.iitm.ac.in/",
  },
  {
    slug: "ciic-crescent",
    name: "CIIC (Crescent)",
    match: "CIIC",
    title: "CIIC Crescent incubator startups",
    intro: "The Crescent Innovation & Incubation Council (CIIC) is a not-for-profit technology business incubator at B.S. Abdur Rahman Crescent Institute in Vandalur, Chennai. It backs startups in life sciences, Industry 4.0, and smart and clean mobility.",
    url: "https://ciic.ventures/",
  },
] as const;

export const incubatorPath = (slug: string) => `/incubators/${slug}`;
export const incubatorOf = (name: string) => INCUBATORS.find((incubator) => incubator.match === name) ?? null;
export function incubatorList() {
  return INCUBATORS.map((incubator) => ({ ...incubator, count: allCompanies().filter((company) => company.incubator === incubator.match).length })).filter((incubator) => incubator.count >= 3);
}

export function getSector(slug: string) {
  return SECTORS.find((sector) => slugifySector(sector.name) === slug) ?? null;
}

export function areaList() {
  const counts = new Map<string, number>();
  for (const company of allCompanies()) counts.set(company.area, (counts.get(company.area) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, slug: slugify(name), count })).sort((a, b) => b.count - a.count);
}

export const getArea = (slug: string) => areaList().find((area) => area.slug === slug) ?? null;

export function sectorList() {
  return SECTORS.map(({ name, color }) => ({ name, color, slug: slugifySector(name), count: allCompanies().filter((company) => company.sector === name).length }))
    .filter((sector) => sector.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** Profiles with too little to say are kept out of search indexes until they're filled in. */
export function isIndexable(company: CompanyDetail) {
  const text = `${company.tagline} ${company.description}`.trim();
  return text.length >= 60 || (Boolean(company.website) && text.length >= 20);
}

export const indexableCompanies = () => allCompanies().filter(isIndexable);

/** A plain factual paragraph built only from the record, written for people, search snippets and AI answers alike. */
export function companySummary(company: CompanyDetail) {
  const sector = company.sector.replace("&", "and");
  const parts = [`${company.name} is a ${company.scaleup ? "Chennai-born" : ""}${company.scaleup ? " " : ""}${sector} ${company.scaleup ? "company" : "startup"} based in ${company.area}, Chennai${company.founded ? `, founded in ${company.founded}` : ""}.`];
  if (company.founders) parts.push(`Founders: ${company.founders.replace(/\s*\([^)]*\)/g, "")}.`);
  if (company.incubator) parts.push(`It is associated with ${company.incubator}.`);
  if (company.funding) parts.push(`Funding: ${company.funding.replace(/\.$/, "")}.`);
  if (company.teamSize) parts.push(`Team size: ${company.teamSize.replace(/\.$/, "")}.`);
  if (company.careersUrl) parts.push(`${company.name} has a careers page for open roles.`);
  return parts.join(" ");
}

export function describe(company: CompanyDetail) {
  return company.tagline || company.blurb || `${company.sector} startup in ${company.area}, Chennai.`;
}

export function topBy<T>(items: T[], key: (item: T) => string, limit = 5) {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

export const listFormat = (items: string[]) => new Intl.ListFormat("en", { style: "long", type: "conjunction" }).format(items);

// ---------- JSON-LD ----------

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: absolute(item.path) })),
  };
}

export function itemListLd(name: string, companies: CompanyDetail[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: companies.length,
    itemListElement: companies.slice(0, 100).map((company, index) => ({
      "@type": "ListItem", position: index + 1, url: absolute(companyPath(company.slug)), name: company.name,
    })),
  };
}

export function faqLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

export const publisherLd = {
  "@type": "Organization",
  name: SITE_NAME,
  url: SITE_URL,
  logo: absolute("/icon.svg"),
};

export const jsonLdScript = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
