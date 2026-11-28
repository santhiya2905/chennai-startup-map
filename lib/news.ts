import "server-only";
import { allCompanies } from "./companies";

export type NewsItem = {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  tag: "Funding" | "Launch" | "Hiring" | "Acquisition" | "Policy" | "";
  /** Slugs of companies on the map that the headline mentions. */
  companies: { slug: string; name: string }[];
};

/** Refresh window for every feed, in seconds. */
export const NEWS_REVALIDATE = 1800;

const FEEDS = [
  { url: "https://news.google.com/rss/search?q=chennai+startup+when:30d&hl=en-IN&gl=IN&ceid=IN:en", source: "" },
  { url: "https://news.google.com/rss/search?q=chennai+startup+funding+when:30d&hl=en-IN&gl=IN&ceid=IN:en", source: "" },
  { url: "https://news.google.com/rss/search?q=%22IIT+Madras%22+startup+when:30d&hl=en-IN&gl=IN&ceid=IN:en", source: "" },
  { url: "https://inc42.com/feed/", source: "Inc42" },
  { url: "https://yourstory.com/feed", source: "YourStory" },
  { url: "https://economictimes.indiatimes.com/tech/startups/rssfeeds/78570540.cms", source: "ET Startups" },
];

const LOCAL = /\b(chennai|madras|tamil nadu|iit[- ]?m\b|iitm|startuptn|tidel|guindy|taramani|omr)\b/i;
const STARTUPISH = /\b(start-?ups?|founders?|co-?founder|raises?|raised|series [a-f]|pre-series|incubat\w*|venture|vc|unicorn|saas|deep-?tech|spinout|accelerator|startuptn|tanseed)\b/i;
const BLOCKED_SOURCES = /instagram|facebook|youtube|x\.com|twitter|linkedin/i;
const STOP_NAMES = new Set(["inc", "labs", "ai", "tech", "technologies", "solutions", "systems", "india", "global", "digital"]);

// Companies distinctive enough to match by name in a headline without false positives.
const matchable = allCompanies()
  .filter((company) => (company.scaleup || company.funded || company.logo) && company.name.length >= 5 && !STOP_NAMES.has(company.name.toLowerCase()))
  .map((company) => {
    const short = company.name.replace(/\s+(corporation|technologies|technology|labs|solutions|systems|india|pvt|private|limited|ltd)\b.*$/i, "").trim();
    const escaped = short.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return { slug: company.slug, name: company.name, pattern: short.length >= 4 ? new RegExp(`(^|[^\\w])${escaped}(?=$|[^\\w])`, "i") : null };
  })
  .filter((company): company is { slug: string; name: string; pattern: RegExp } => Boolean(company.pattern));

const decode = (value: string) => value
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;|&#8217;|&rsquo;/g, "’")
  .replace(/&#8216;|&lsquo;/g, "‘").replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"').replace(/&#8211;|&ndash;/g, "–").replace(/&#8212;|&mdash;/g, "—")
  .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
  .replace(/\s+/g, " ").trim();

const field = (item: string, tag: string) => {
  const match = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? decode(match[1]) : "";
};

function tagOf(title: string): NewsItem["tag"] {
  if (/\b(acquires|acquired|acquisition|merges|buys)\b/i.test(title)) return "Acquisition";
  if (/\b(raises|raised|funding|seed|series [a-f]|pre-series|investment|invests|backed|crore round|\$\d+(\.\d+)?\s?(mn|million|m)\b|rs \d+ cr)/i.test(title)) return "Funding";
  if (/\b(hiring|hire|jobs|layoffs?)\b/i.test(title)) return "Hiring";
  if (/\b(launch(es|ed)?|unveils?|introduces|rolls out|debuts)\b/i.test(title)) return "Launch";
  if (/\b(policy|government|startuptn|scheme|grant|tansim|tanseed|minister)\b/i.test(title)) return "Policy";
  return "";
}

async function readFeed(feed: (typeof FEEDS)[number]): Promise<NewsItem[]> {
  try {
    const response = await fetch(feed.url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ChennaiStartupMap/1.0)" },
      next: { revalidate: NEWS_REVALIDATE },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return [];
    const xml = await response.text();
    const items: NewsItem[] = [];
    for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      let title = field(item, "title");
      let source = feed.source || field(item, "source");
      // Google News appends " - Publisher" to every title.
      if (!feed.source && source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3));
      const url = field(item, "link") || (item.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? "");
      const published = new Date(field(item, "pubDate") || field(item, "dc:date"));
      if (!title || !url || Number.isNaN(published.getTime())) continue;
      const companies = matchable.filter((company) => company.pattern.test(title)).slice(0, 3).map(({ slug, name }) => ({ slug, name }));
      // Headline must be about Chennai or name a company on the map; descriptions match far too loosely.
      if (companies.length === 0 && !(LOCAL.test(title) && STARTUPISH.test(title))) continue;
      source = source.replace(/\.com$/i, "");
      if (BLOCKED_SOURCES.test(source)) continue;
      items.push({ id: url, title, url, source, publishedAt: published.toISOString(), tag: tagOf(title), companies });
    }
    return items;
  } catch {
    return [];
  }
}

const FILLER = new Set(["the", "a", "an", "in", "of", "for", "to", "and", "by", "on", "at", "its", "with", "from", "led", "s"]);
const wordsOf = (title: string) => new Set(title.toLowerCase().replace(/[^a-z0-9₹$]+/g, " ").split(" ").filter((word) => word.length > 1 && !FILLER.has(word)));

/** Same story from several outlets: share most words, or name the same company with the same tag within three days. */
function sameStory(a: NewsItem & { words: Set<string> }, b: NewsItem & { words: Set<string> }) {
  let shared = 0;
  for (const word of a.words) if (b.words.has(word)) shared++;
  if (shared / Math.min(a.words.size, b.words.size) >= 0.6) return true;
  const close = Math.abs(new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()) < 3 * 24 * 3600 * 1000;
  return close && a.tag !== "" && a.tag === b.tag && a.companies.some((company) => b.companies.some((other) => other.slug === company.slug));
}

export async function getNews(limit = 30): Promise<NewsItem[]> {
  const batches = await Promise.all(FEEDS.map(readFeed));
  const cutoff = Date.now() - 45 * 24 * 3600 * 1000;
  const kept: (NewsItem & { words: Set<string> })[] = [];
  const candidates = batches.flat()
    .filter((item) => new Date(item.publishedAt).getTime() > cutoff)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  for (const item of candidates) {
    const withWords = { ...item, words: wordsOf(item.title) };
    if (kept.some((other) => sameStory(other, withWords))) continue;
    kept.push(withWords);
    if (kept.length >= limit) break;
  }
  return kept.map(({ words: _words, ...item }) => item);
}
