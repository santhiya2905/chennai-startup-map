import "server-only";
import raw from "@/data/startups.json";
import type { CompanyDetail, CompanySummary } from "./shared";

type RawCompany = (typeof raw)[number];

function blurbOf(company: RawCompany) {
  const text = company.tagline || company.description;
  if (text.length <= 140) return text;
  const cut = text.slice(0, 140);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s-]+$/, "")}…`;
}

function prominence(company: RawCompany) {
  return (company.scaleup ? 1000 : 0) + (company.logo ? 200 : 0) + (company.funded ? 120 : 0) + (company.incubator ? 60 : 0)
    + (company.tagline ? 30 : 0) + (company.website ? 20 : 0) + (company.description ? 10 : 0) + (company.careersUrl ? 10 : 0);
}

// Rank 0 is the least prominent; map clusters show the logo of their highest-ranked company.
const ranked = [...raw].sort((a, b) => prominence(a) - prominence(b) || b.name.localeCompare(a.name));
const rankOf = new Map(ranked.map((company, index) => [company.slug, index]));

const details: CompanyDetail[] = raw.map((company) => ({
  slug: company.slug,
  name: company.name,
  blurb: blurbOf(company),
  sector: company.sector,
  tags: company.tags,
  area: company.area,
  lat: company.lat,
  lng: company.lng,
  logo: company.logo,
  founded: company.founded,
  funded: company.funded,
  hiring: Boolean(company.careersUrl),
  scaleup: company.scaleup,
  incubator: company.incubator,
  careersUrl: company.careersUrl,
  rank: rankOf.get(company.slug) ?? 0,
  legalName: company.legalName,
  tagline: company.tagline,
  description: company.description,
  website: company.website,
  founders: company.founders,
  teamSize: company.teamSize,
  funding: company.funding,
  hiringNote: company.hiringNote,
  sources: company.sources,
})).sort((a, b) => b.rank - a.rank);

const bySlug = new Map(details.map((company) => [company.slug, company]));

export const allCompanies = () => details;

export const getCompany = (slug: string) => bySlug.get(slug) ?? null;

export function toSummary(company: CompanyDetail): CompanySummary {
  return {
    slug: company.slug, name: company.name, blurb: company.blurb, sector: company.sector, tags: company.tags,
    area: company.area, lat: company.lat, lng: company.lng, logo: company.logo, founded: company.founded,
    funded: company.funded, hiring: company.hiring, scaleup: company.scaleup, incubator: company.incubator,
    careersUrl: company.careersUrl, rank: company.rank,
  };
}

export const summaries = () => details.map(toSummary);

export function relatedCompanies(company: CompanyDetail, limit = 6) {
  return details
    .filter((other) => other.slug !== company.slug && other.sector === company.sector)
    .map((other) => ({ other, score: (other.area === company.area ? 2 : 0) + (other.logo ? 1 : 0) + other.rank / details.length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ other }) => other);
}

export function datasetStats() {
  return {
    total: details.length,
    mapped: details.filter((company) => company.lat != null).length,
    areas: new Set(details.map((company) => company.area)).size,
  };
}
