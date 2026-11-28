// Canonical site URL for metadata, sitemap, llms.txt and share links. NEXT_PUBLIC_SITE_URL overrides it (e.g. for staging).
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL
  ?? "https://www.startupschennai.com";
