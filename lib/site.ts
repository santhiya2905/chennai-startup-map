// Canonical site URL for metadata, sitemap and share links. Set NEXT_PUBLIC_SITE_URL once a custom domain is live.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
