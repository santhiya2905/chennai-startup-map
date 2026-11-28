// Writes outreach.csv: startups to contact first for ad slots and badges, with their profile links.
// Order: hiring + funded, then funded, then hiring, then the rest with a website. outreach.csv is git-ignored.
import { readFileSync, writeFileSync } from "node:fs";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.startupschennai.com";
const companies = JSON.parse(readFileSync(new URL("../data/startups.json", import.meta.url), "utf8"));
const segment = (c) => (c.careersUrl && c.funded ? "1 hiring + funded" : c.funded ? "2 funded" : c.careersUrl ? "3 hiring" : "4 listed");
// Quote every cell; neutralise leading = + - @ so spreadsheet apps never run a cell as a formula.
const cell = (v) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

const rows = companies
  .filter((c) => c.website)
  .map((c) => ({ segment: segment(c), name: c.name, sector: c.sector, area: c.area, website: c.website, careers: c.careersUrl, profile: `${SITE}/company/${c.slug}` }))
  .sort((a, b) => a.segment.localeCompare(b.segment) || a.name.localeCompare(b.name));

const header = ["segment", "name", "sector", "area", "website", "careers", "profile"];
writeFileSync("outreach.csv", [header.join(","), ...rows.map((r) => header.map((h) => cell(r[h])).join(","))].join("\n") + "\n");
const counts = rows.reduce((acc, r) => ({ ...acc, [r.segment]: (acc[r.segment] ?? 0) + 1 }), {});
console.log(`outreach.csv: ${rows.length} startups with websites`, counts);
