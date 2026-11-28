import type { Metadata } from "next";
import Link from "next/link";
import SubscribeForm from "@/components/subscribe-form";
import { getNews } from "@/lib/news";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Chennai startup news: funding, launches and hiring",
  description: "The latest news about Chennai startups, refreshed every 30 minutes: funding rounds, launches, acquisitions and hiring, from Inc42, YourStory, ET Startups and more.",
  alternates: { canonical: "/news" },
};

export default async function NewsPage() {
  const items = await getNews(60);
  return (
    <main className="profile-page">
      <nav className="profile-nav">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span className="brand-copy"><b>Chennai</b><em> Startup Map</em></span>
        </Link>
        <Link href="/" className="submit-button">Open the map <span aria-hidden="true">↗</span></Link>
      </nav>
      <section className="news-page">
        <h1>Chennai startup news</h1>
        <p className="news-page-intro">Funding rounds, launches, acquisitions and hiring from Chennai&rsquo;s startup ecosystem. Refreshed every 30 minutes from Google News, Inc42, YourStory and ET Startups.</p>
        <div id="subscribe"><SubscribeForm source="news-page" /></div>
        {items.length === 0 ? <p className="news-page-intro">No stories right now. Check back soon.</p> : (
          <ol className="news-list">
            {items.map((item) => (
              <li key={item.id}>
                <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a>
                <p>
                  <span>{item.source}</span>
                  <time dateTime={item.publishedAt}>{new Date(item.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time>
                  {item.tag && <em>{item.tag}</em>}
                  {item.companies.map((company) => <Link key={company.slug} href={`/company/${company.slug}`}>{company.name}</Link>)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
