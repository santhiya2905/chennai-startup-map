// Builds the curated dataset the site ships with.
//
//   data/source/startups.csv        raw export of the shared Google Sheet's "Startups" tab (npm run sync-data)
//   data/source/cleaning.csv        the sheet's "Cleaning results" tab: liveness / location check per company
//   data/source/exclusions.csv      the sheet's "Exclusions" tab: rows archived after review
//   data/source/new-startups.csv    the sheet's "New startups" tab: additions not yet merged into "Startups"
//   data/curation/decisions.jsonl   one curation decision per company (keep / remove / review)
//   data/localities.json            canonical Chennai neighbourhoods with centroids + aliases
//   public/logos/*.png              self-hosted logos (npm run fetch-logos)
//
// Output: data/startups.json (only `keep` rows, normalised) and data/report.json (what was dropped and why).
// Rows in the sheet that have no curation decision yet are listed as `uncurated` and left out.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import Papa from "papaparse";

const ROOT = new URL("..", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");

export const SECTORS = [
  "AI & Data", "SaaS & Enterprise", "Fintech", "Healthtech & Biotech", "Edtech", "Climate & Energy",
  "Mobility & EV", "Logistics & Supply Chain", "Deeptech & Hardware", "Space & Defence", "Agritech & Food",
  "Consumer & D2C", "Media, Gaming & Content", "Proptech & Construction", "Cybersecurity", "Developer Tools",
  "HR & Work", "Travel & Hospitality", "Social Impact",
];

// Greater Chennai bounding box (includes Sriperumbudur / Mahindra World City / Thiruvallur).
const BBOX = { minLat: 12.6, maxLat: 13.35, minLng: 79.8, maxLng: 80.36 };
const MAX_LOCALITY_KM = 4.5;

// New sheet rows stay hidden until they get a decision in data/curation/decisions.jsonl.
// INCLUDE_UNCURATED=1 shows them with rule-based normalisation (useful before curation exists).
const INCLUDE_UNCURATED = process.env.INCLUDE_UNCURATED === "1";

const SECTOR_RULES = [
  ["Space & Defence", /space|satellite|rocket|defen[cs]e|aerospace/i],
  ["Cybersecurity", /cyber|security software|infosec/i],
  ["Developer Tools", /developer|devops|api platform|low-code|no-code/i],
  ["Fintech", /fintech|financ|bank|payment|wealth|insur|credit|lending|invest/i],
  ["Healthtech & Biotech", /health|medic|biotech|pharma|wellness|diagnos|hospital|life ?science/i],
  ["Edtech", /edtech|educat|learning|skill/i],
  ["Climate & Energy", /climate|energy|solar|renewable|clean ?tech|waste|recycl|environment|water/i],
  ["Mobility & EV", /\bev\b|electric vehicle|mobility|automotive|vehicle/i],
  ["Logistics & Supply Chain", /logistic|supply chain|transport|freight|warehous/i],
  ["Agritech & Food", /agri|farm|food|beverage|dairy|aqua/i],
  ["AI & Data", /\bai\b|artificial|machine learning|analytics|\bdata\b|computer vision|ar\/vr|vr\b/i],
  ["Deeptech & Hardware", /deep ?tech|robot|drone|semiconductor|hardware|iot|electronic|3d print|manufactur|industrial/i],
  ["HR & Work", /human resource|\bhr\b|recruit|staffing|workforce/i],
  ["Proptech & Construction", /real estate|proptech|construction|architect|interior/i],
  ["Travel & Hospitality", /travel|tourism|hospitality|hotel/i],
  ["Media, Gaming & Content", /media|gaming|game|content|entertain|animation|advertis|marketing/i],
  ["Consumer & D2C", /consumer|d2c|e-?commerce|retail|fashion|apparel|textile|beauty|lifestyle|jewel/i],
  ["Social Impact", /social|ngo|impact|rural/i],
  ["SaaS & Enterprise", /saas|software|enterprise|cloud|it services|technology|telecom/i],
];

function fallbackDecision(row, rawName) {
  const haystack = `${row.Sector ?? ""}`;
  const sector = SECTOR_RULES.find(([, rule]) => rule.test(haystack))?.[0]
    ?? SECTOR_RULES.find(([, rule]) => rule.test(row["What they do"] ?? ""))?.[0]
    ?? "SaaS & Enterprise";
  const name = rawName
    .replace(/\s*\([^)]*\b(private|pvt|ltd|limited|llp)\b[^)]*\)/gi, "")
    .replace(/\((opc)\)/gi, "")
    .replace(/\b(private|pvt\.?)\s*(limited|ltd\.?)\b/gi, "")
    .replace(/\b(limited|ltd\.?|llp)\b\.?/gi, "")
    .replace(/\s{2,}/g, " ").trim()
    .replace(/^(.)/, (c) => c.toUpperCase());
  const description = publicDescription(row["What they do"]);
  return {
    verdict: "keep", name, sector,
    tags: [clean(row.Sector).toLowerCase()].filter((tag) => tag && tag.length < 28),
    tagline: description.length <= 110 ? description.replace(/\.$/, "") : "",
    scaleup: /\bunicorn\b|\bpublic \(|\bnasdaq\b|\bnse\b|\bbse\b|\blisted\b/i.test(row.Funding ?? ""),
    incubator: /iitm|iit-m|iit madras|rtbi|pravartak|respark/i.test(`${row["Source link"]} ${row.Area}`) ? "IIT Madras"
      : /ciic|crescent/i.test(`${row["Source link"]} ${row.Area}`) ? "CIIC" : "",
  };
}

export const companyKey = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "");

const slugify = (value) =>
  value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "company";

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " " };

const clean = (value) => {
  const text = (value ?? "").replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (entity) => ENTITIES[entity]).replace(/\\"/g, '"').replace(/\s+/g, " ").trim();
  return /^#(REF|N\/A|VALUE|ERROR)!?/i.test(text) ? "" : text;
};

// The sheet's "What they do" column mixes public descriptions with researchers' verification notes.
const RESEARCH_NOTE = /\b(unverified|verified|verify|legal[- ]entity|legal cin|cin\b|u\d{5}[a-z]{2}\d{4}|roc\b|mca\b|registry|tofler|zauba|corporatedir|ynos|secondary (source|business|directory)|first-party|directory (listing|describes)|per a company|own site describes|own-site|not deep-checked|user[- ]fit|as of \d{1,2} \w+ 20\d\d|\(\w+ 20\d\d\)$)/i;

function publicDescription(value) {
  const sentences = clean(value).split(/(?<=[.;!?])\s+/);
  const kept = sentences.filter((sentence) => !RESEARCH_NOTE.test(sentence));
  return kept.join(" ").replace(/\s*[;,]\s*$/, "").trim();
}

const firstUrl = (value) => {
  const match = clean(value).match(/https?:\/\/[^\s;,|)"']+/i)?.[0]?.replace(/[.]+$/, "") ?? "";
  try { return match ? new URL(match).toString() : ""; } catch { return ""; }
};

// Hosts many companies share: a URL on one of these says nothing about which company it is.
const SHARED_HOSTS = /(^|\.)(linkedin\.com|sites\.google\.com|google\.com|facebook\.com|instagram\.com|x\.com|twitter\.com|youtube\.com|wixsite\.com|wix\.com|wordpress\.com|blogspot\.com|github\.io|notion\.site|carrd\.co|webflow\.io|business\.site|linktr\.ee|medium\.com|crunchbase\.com|tracxn\.com|indianstartupmap\.com|iitm\.ac\.in|rtbi\.in|iitmpravartak\.org\.in)$/i;

// Dedupe on the company's own site. Shared hosts return "" so they never merge two companies.
const siteKey = (url) => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (SHARED_HOSTS.test(host)) return "";
    const path = parsed.pathname.replace(/\/+$/, "");
    return path && path !== "/" ? `${host}${path}`.toLowerCase() : host;
  } catch { return ""; }
};

const domainOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
};

function haversineKm(aLat, aLng, bLat, bLng) {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLng = (bLng - aLng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

function resolveArea(localities, rawArea, lat, lng) {
  const text = rawArea.toLowerCase();
  // Text first: the sheet's own neighbourhood is usually more specific than a geocoded pin.
  let best = null;
  for (const locality of localities) {
    for (const alias of locality.aliases) {
      const at = text.indexOf(alias);
      if (at !== -1 && (!best || at < best.at || (at === best.at && alias.length > best.alias.length))) {
        best = { locality, alias, at };
      }
    }
  }
  if (best) return best.locality.name;
  if (lat != null && lng != null) {
    let nearest = null;
    for (const locality of localities) {
      const km = haversineKm(lat, lng, locality.lat, locality.lng);
      if (!nearest || km < nearest.km) nearest = { name: locality.name, km };
    }
    if (nearest && nearest.km <= MAX_LOCALITY_KM) return nearest.name;
  }
  return "Greater Chennai";
}

// Readable hiring note: links are shown as buttons, so strip them out of the text.
function hiringNoteOf(careers) {
  const text = careers
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\b(careers?|jobs?|apply|openings?)\s*:\s*(?=[;,.]|$)/gi, "")
    .replace(/\s*[;,]\s*(?=[;,.]|$)/g, "")
    .replace(/[:;,\s(]+$/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  // The sheet mixes public hiring lines with internal research notes; only the former are shown.
  if (!/^(actively |currently |now )?hiring\b/i.test(text)) return "";
  if (/\b(not|unverified|unresolved|user[- ]fit|do not|deep-checked|verify|verified)\b/i.test(text)) return "";
  return text.length >= 18 ? text : "";
}

function parseYear(value) {
  const year = Number(clean(value).match(/\b(19[5-9]\d|20[0-4]\d)\b/)?.[1]);
  return Number.isFinite(year) && year <= new Date().getFullYear() ? year : null;
}

// Funding cells carry research notes ("CONFLICT: ...", "(Tracxn SECONDARY)"). Keep only the public claim.
const FUNDING_NOISE = /conflict|secondary|not independently|unverified|not verified|obscured|not reconciled|not ?current|not proof|neither|retained|ownabout|explicitly|not treated|not this company|fetched|not all primary|not (an )?equity|not cash|undated|due diligence|employer job|amount\/date|^not |\bnot (a|an|all|automatically|summed|new|closed|evidence|identified|disclosed)\b|do not|was wrong|stale|prospective|in talks|historical job|aggregator|capex|not adopted|affiliation per|tracxn|preqin|pitchbook|mca:|getlatka/i;
function publicFunding(raw) {
  const text = clean(raw)
    .replace(/\s*\([^)]*\)/g, (part) => (FUNDING_NOISE.test(part) ? "" : part))
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/(\d)(crore|lakh|rounds?|million)/gi, "$1 $2")
    .replace(/:(?=\S)/g, ": ");
  if (/^(not stated|n\/?a|unknown|none|-)$/i.test(text)) return "";
  return text
    .split(/(?<=[.;])\s+|\s+\|\s+/)
    .filter((part) => !FUNDING_NOISE.test(part) && !/^(unfunded|no )/i.test(part))
    .reduce((kept, part) => (kept && kept.length + part.length > 220 ? kept : `${kept} ${part}`.trim()), "")
    .replace(/[;,|\s]+$/, "")
    .trim();
}

const normalizeIncubator = (value) => (/^(iitm\b|iit madras)/i.test(value) ? "IIT Madras" : value);

function isFunded(funding) {
  if (!funding) return false;
  if (/^bootstrapped\b/i.test(funding) && !/seed|series|raised|\$|₹|rs\.?|crore|grant|angel/i.test(funding)) return false;
  return /seed|series|raised|\$|₹|rs\.?\s?\d|crore|lakh|million|\bm\b|angel|grant|funded|ipo|public|nasdaq|nse|bse|unicorn|acquired/i.test(funding);
}

function sourceLabel(url) {
  const host = domainOf(url);
  const known = {
    "indianstartupmap.com": "Indian Startup Map", "rtbi.in": "RTBI, IIT Madras", "iitmpravartak.org.in": "IITM Pravartak",
    "inc42.com": "Inc42", "ciic.ventures": "CIIC", "respark.iitm.ac.in": "IIT Madras Research Park",
    "economictimes.indiatimes.com": "Economic Times", "linkedin.com": "LinkedIn", "tracxn.com": "Tracxn",
  };
  return known[host] ?? host;
}

function loadDecisions() {
  const path = new URL("data/curation/decisions.jsonl", ROOT);
  const map = new Map();
  if (!existsSync(path)) return map;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const decision = JSON.parse(line);
    map.set(decision.key, decision);
  }
  return map;
}

function loadCsv(path) {
  const url = new URL(path, ROOT);
  if (!existsSync(url)) return [];
  return Papa.parse(readFileSync(url, "utf8"), { header: true, skipEmptyLines: true }).data;
}

// "Cleaning results" buckets: 1 CLEAN (site loads), 2 FREELANCE-TARGET (site dead, parked or hijacked),
// 3 REMOVE (shut down / no operating evidence), 4 NOT CHENNAI.
function loadLiveness() {
  const map = new Map();
  for (const row of loadCsv("data/source/cleaning.csv")) {
    if (!row.Company || !row.Bucket) continue;
    map.set(companyKey(row.Company), { bucket: row.Bucket, reason: clean(row.Reason) });
  }
  for (const row of loadCsv("data/source/exclusions.csv")) {
    if (row.Company && /removed/i.test(row.Disposition ?? "") && !/restored/i.test(row.Disposition ?? "")) {
      map.set(companyKey(row.Company), { bucket: "3 REMOVE", reason: clean(row["Evidence & removal basis"]) });
    }
  }
  for (const row of loadCsv("data/source/new-startups.csv")) {
    if (!row.Company) continue;
    // Same vocabulary as cleaning.csv. Anything unrecognised fails closed: the link is hidden.
    const raw = clean(row.Bucket);
    const bucket = /^(1\s)?clean\b/i.test(raw) ? "1 CLEAN"
      : /^3\b|dupe|excluded|remove/i.test(raw) ? "3 REMOVE"
      : /^4\b|not chennai/i.test(raw) ? "4 NOT CHENNAI"
      : "2 UNVERIFIED";
    if (!map.has(companyKey(row.Company))) map.set(companyKey(row.Company), { bucket, reason: clean(row.Reason) });
  }
  return map;
}

function main() {
  const localities = JSON.parse(read("data/localities.json"));
  const decisions = loadDecisions();
  const liveness = loadLiveness();
  const { data: mainRows } = Papa.parse(read("data/source/startups.csv"), { header: true, skipEmptyLines: true });
  const seenKeys = new Set(mainRows.map((row) => companyKey(clean(row.Company))));
  const newRows = loadCsv("data/source/new-startups.csv")
    .filter((row) => !seenKeys.has(companyKey(clean(row.Company))))
    .map((row) => ({ ...row, _fromNewTab: true }));
  const rows = [...mainRows, ...newRows];
  const removedSites = new Set();

  const report = { generatedAt: new Date().toISOString(), totalRows: rows.length, kept: 0, removed: {}, review: [], uncurated: [], problems: [] };
  const companies = [];
  const usedSlugs = new Set();

  for (const row of rows) {
    const rawName = clean(row.Company);
    if (!rawName) continue;
    const key = companyKey(rawName);
    const check = liveness.get(key);
    const rowSite = siteKey(firstUrl(row.Website));
    if (row._fromNewTab && rowSite && removedSites.has(rowSite)) {
      (report.removed.duplicate_of_removed ??= []).push({ name: rawName, reason: `Website ${rowSite} belongs to a removed listing` });
      continue;
    }
    if (check && /^3 REMOVE|^4 NOT CHENNAI/i.test(check.bucket)) {
      if (rowSite) removedSites.add(rowSite);
      const code = /^4/.test(check.bucket) ? "not_chennai" : "not_operating";
      (report.removed[code] ??= []).push({ name: rawName, reason: check.reason });
      continue;
    }
    let decision = decisions.get(key);
    if (!decision) {
      report.uncurated.push(rawName);
      if (decisions.size > 0 && !INCLUDE_UNCURATED) continue;
      decision = fallbackDecision(row, rawName);
    } else if (decision.verdict === "keep") {
      // Kept by a rule rather than a reviewer: fill whatever the decision left out.
      const fallback = fallbackDecision(row, rawName);
      decision = { ...fallback, ...Object.fromEntries(Object.entries(decision).filter(([, value]) => value !== "" && value != null && !(Array.isArray(value) && value.length === 0))) };
    }
    if (decision.verdict === "remove") {
      if (rowSite) removedSites.add(rowSite);
      (report.removed[decision.reason_code || "other"] ??= []).push({ name: rawName, reason: decision.reason });
      continue;
    }
    if (decision.verdict !== "keep") { report.review.push({ name: rawName, reason: decision.reason }); continue; }

    if (!SECTORS.includes(decision.sector)) report.problems.push(`${rawName}: unknown sector "${decision.sector}"`);

    const siteDown = Boolean(check && /^2 /.test(check.bucket));
    const website = firstUrl(row.Website);
    const domain = siteKey(website);

    let lat = Number.parseFloat(row.Lat);
    let lng = Number.parseFloat(row.Long);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) { lat = null; lng = null; }
    else if (lat < BBOX.minLat || lat > BBOX.maxLat || lng < BBOX.minLng || lng > BBOX.maxLng) {
      report.problems.push(`${rawName}: pin ${lat},${lng} is outside Chennai — pin dropped`);
      lat = null; lng = null;
    }

    const name = clean(decision.name) || rawName;
    let slug = slugify(name);
    for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(name)}-${n}`;
    usedSlugs.add(slug);

    const funding = publicFunding(row.Funding);
    const careers = clean(row["Careers page / hiring signals"]);
    const sources = clean(row["Source link"]).split(/\s*[|;]\s*|\s+/).map(firstUrl).filter(Boolean);
    const logoFile = `logos/${slug}.png`;

    const careersUrl = firstUrl(careers);
    companies.push({
      _site: domain,
      _siteDown: siteDown,
      _filled: Object.values(row).filter((value) => typeof value === "string" && clean(value)).length,
      slug,
      name,
      legalName: rawName !== name ? rawName : "",
      tagline: clean(decision.tagline),
      description: publicDescription(row["What they do"]),
      sector: decision.sector,
      tags: (decision.tags ?? []).map((tag) => String(tag).toLowerCase().trim()).filter(Boolean).slice(0, 3),
      area: resolveArea(localities, clean(row.Area), lat, lng),
      lat: lat == null ? null : Math.round(lat * 1e5) / 1e5,
      lng: lng == null ? null : Math.round(lng * 1e5) / 1e5,
      // Dead, parked or hijacked sites are never linked.
      website: siteDown ? "" : website,
      checked: check ? (siteDown ? "site-down" : /^1 /.test(check.bucket) ? "live" : "pending") : "unchecked",
      founded: parseYear(row.Founded),
      founders: clean(row.Founders),
      teamSize: clean(row["Team size"]),
      funding,
      funded: isFunded(funding),
      careersUrl: siteDown && domainOf(careersUrl) === domainOf(website) ? "" : careersUrl,
      hiringNote: hiringNoteOf(careers),
      scaleup: Boolean(decision.scaleup),
      incubator: normalizeIncubator(clean(decision.incubator)),
      logoSource: clean(row["Logo URL"]),
      logo: existsSync(new URL(`public/${logoFile}`, ROOT)) ? `/${logoFile}` : "",
      sources: sources.slice(0, 3).map((url) => ({ url, label: sourceLabel(url) })),
    });
  }

  // Same company listed twice (legal name + brand name, or a second row from another tab).
  // Matched on website, or on the brand core of the name within the same sector.
  // The row with a pin and logo wins; empty fields are filled from the duplicate.
  const coreName = (name) => name.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/\b(the|private|pvt|limited|ltd|llp|opc|india|technologies|technology|tech|energy|labs|solutions|systems|innovations|company|inc|ai)\b/g, " ").replace(/[^a-z0-9]+/g, "");
  const score = (c) => (c.lat != null ? 1000 : 0) + (c.logo ? 100 : 0) + (c.tagline ? 20 : 0) + c._filled;
  // Union-find, so a row that matches two existing groups joins them instead of picking one.
  const parent = companies.map((_, index) => index);
  const find = (index) => (parent[index] === index ? index : (parent[index] = find(parent[index])));
  const owner = new Map();
  companies.forEach((company, index) => {
    const core = coreName(company.name);
    const keys = [company._site && `site:${company._site}`, core.length >= 5 && `name:${company.sector}:${core}`].filter(Boolean);
    for (const k of keys) {
      if (owner.has(k)) parent[find(index)] = find(owner.get(k));
      else owner.set(k, index);
    }
  });
  const groups = new Map();
  companies.forEach((company, index) => {
    const root = find(index);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(company);
  });
  const deduped = [];
  for (const group of groups.values()) {
    const [best, ...rest] = [...group].sort((a, b) => score(b) - score(a) || a.name.length - b.name.length);
    for (const other of rest) {
      // Text only. Links and logos stay with the row they came from: a name match is not proof two
      // rows share a website, and a duplicate's link may be one the liveness check suppressed.
      for (const field of ["tagline", "description", "hiringNote", "funding", "founders", "teamSize", "incubator"]) {
        if (!best[field] && other[field]) best[field] = other[field];
      }
      if (!best.founded && other.founded) best.founded = other.founded;
      best.funded ||= other.funded;
      best.scaleup ||= other.scaleup;
      report.problems.push(`${other.legalName || other.name}: duplicate of ${best.legalName || best.name} — merged`);
    }
    deduped.push(best);
  }
  companies.length = 0;
  for (const { _site, _siteDown, _filled, ...company } of deduped) companies.push(company);

  companies.sort((a, b) => Number(b.scaleup) - Number(a.scaleup) || a.name.localeCompare(b.name));
  report.kept = companies.length;
  report.removedCount = Object.values(report.removed).reduce((sum, list) => sum + list.length, 0);

  writeFileSync(new URL("data/startups.json", ROOT), JSON.stringify(companies, null, 0) + "\n");
  writeFileSync(new URL("data/report.json", ROOT), JSON.stringify(report, null, 2) + "\n");
  writeFileSync(new URL("data/meta.json", ROOT), JSON.stringify({ generatedAt: report.generatedAt, total: companies.length }, null, 2) + "\n");

  const removedSummary = Object.entries(report.removed).map(([code, list]) => `${code}: ${list.length}`).join(", ");
  console.log(`Kept ${companies.length} of ${rows.length} rows. Removed ${report.removedCount} (${removedSummary}).`);
  console.log(`Review: ${report.review.length}. Uncurated: ${report.uncurated.length}. Problems: ${report.problems.length}.`);
  console.log(`With pins: ${companies.filter((c) => c.lat != null).length}. With logos: ${companies.filter((c) => c.logo).length}.`);
  if (report.uncurated.length) {
    console.log(INCLUDE_UNCURATED || decisions.size === 0
      ? "Uncurated rows are included with rule-based normalisation."
      : "Uncurated rows are hidden until they get a decision in data/curation/decisions.jsonl (or run with INCLUDE_UNCURATED=1).");
  }
}

main();
