import type { MetadataRoute } from "next";
import { UPDATED_AT, indexableCompanies } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, lastModified: UPDATED_AT, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/llms.txt`, lastModified: UPDATED_AT, priority: 0.5 },
    { url: `${SITE_URL}/news`, changeFrequency: "hourly", priority: 0.7 },
    { url: `${SITE_URL}/advertise`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/submit`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/creators`, changeFrequency: "yearly", priority: 0.2 },
    ...indexableCompanies().map((company) => ({ url: `${SITE_URL}/company/${company.slug}`, lastModified: UPDATED_AT, changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
