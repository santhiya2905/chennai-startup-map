// Downloads each company's logo once into public/logos/<slug>.png so the site never hotlinks.
// Uses the sheet's logo URL when it is a real image, otherwise the site's favicon (128px).
// Google's favicon service answers 404 with a generic globe when a site has no icon; those are skipped.
// Logos for companies no longer in data/startups.json are deleted.

import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url);
const OUT = new URL("public/logos/", ROOT);
const companies = JSON.parse(readFileSync(new URL("data/startups.json", ROOT), "utf8"));
mkdirSync(OUT, { recursive: true });

const favicon = (site) =>
  `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(site)}&size=128`;

const ownLogo = (company) => company.logoSource && !/gstatic\.com|google\.com/.test(company.logoSource);

function candidates(company) {
  const list = [];
  if (ownLogo(company)) list.push(company.logoSource);
  // Dead, parked or hijacked domains: their favicon may belong to whoever holds the domain now.
  if (company.checked === "site-down") return list;
  if (company.website) {
    try { list.push(favicon(new URL(company.website).origin)); } catch {}
  } else if (/gstatic\.com\/faviconV2/.test(company.logoSource)) list.push(company.logoSource);
  return list;
}

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), headers: { "User-Agent": "chennai-startup-map-logo-fetch" } });
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || !type.startsWith("image/") || type.includes("svg")) return null;
  const bytes = Buffer.from(await response.arrayBuffer());
  return bytes.length > 200 && bytes.length < 400_000 ? bytes : null;
}

const keep = new Set(companies.filter((company) => company.checked !== "site-down" || ownLogo(company)).map((company) => `${company.slug}.png`));
let removed = 0;
for (const file of readdirSync(OUT)) if (!keep.has(file)) { unlinkSync(new URL(file, OUT)); removed++; }

const queue = companies.filter((company) => keep.has(`${company.slug}.png`) && !existsSync(new URL(`${company.slug}.png`, OUT)));
let saved = 0;
let missing = 0;
async function worker() {
  for (let company = queue.shift(); company; company = queue.shift()) {
    let bytes = null;
    for (const url of candidates(company)) {
      bytes = await download(url).catch(() => null);
      if (bytes) break;
    }
    if (bytes) { writeFileSync(new URL(`${company.slug}.png`, OUT), bytes); saved++; } else missing++;
  }
}
await Promise.all(Array.from({ length: 12 }, worker));
console.log(`Logos: saved ${saved}, no logo ${missing}, removed ${removed} stale. Run npm run data to relink them.`);
