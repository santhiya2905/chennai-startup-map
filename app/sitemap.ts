import type { MetadataRoute } from "next";
import { UPDATED_AT, areaList, areaPath, incubatorList, incubatorPath, indexableCompanies, sectorList, sectorPath } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, lastModified: UPDATED_AT, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/llms.txt`, lastModified: UPDATED_AT, priority: 0.5 },
    { url: `${SITE_URL}/startups`, lastModified: UPDATED_AT, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/hiring`, lastModified: UPDATED_AT, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/funded`, lastModified: UPDATED_AT, changeFrequency: "weekly", priority: 0.8 },
    ...incubatorList().map((incubator) => ({ url: `${SITE_URL}${incubatorPath(incubator.slug)}`, lastModified: UPDATED_AT, changeFrequency: "weekly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/insights`, lastModified: UPDATED_AT, changeFrequency: "weekly", priority: 0.8 },
    ...sectorList().map((sector) => ({ url: `${SITE_URL}${sectorPath(sector.name)}`, lastModified: UPDATED_AT, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...areaList().filter((area) => area.count >= 3).map((area) => ({ url: `${SITE_URL}${areaPath(area.name)}`, lastModified: UPDATED_AT, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/news`, changeFrequency: "hourly", priority: 0.7 },
    { url: `${SITE_URL}/advertise`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/submit`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/creators`, changeFrequency: "yearly", priority: 0.2 },
    ...indexableCompanies().map((company) => ({ url: `${SITE_URL}/company/${company.slug}`, lastModified: UPDATED_AT, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
