import { getNews } from "@/lib/news";

// Rebuilt at most every 30 minutes; the map's news panel polls this.
export const revalidate = 1800;

export async function GET() {
  const items = await getNews(30);
  return Response.json({ updatedAt: new Date().toISOString(), items }, {
    headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" },
  });
}
