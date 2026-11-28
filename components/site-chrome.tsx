import Link from "next/link";
import SubscribeForm from "./subscribe-form";
import { areaList, areaPath, incubatorList, incubatorPath, sectorList, sectorPath, UPDATED_LABEL } from "@/lib/seo";

export function SiteHeader() {
  return (
    <nav className="profile-nav" aria-label="Site">
      <Link href="/" className="brand">
        <span className="brand-mark" aria-hidden="true">C</span>
        <span className="brand-copy"><b>Chennai</b><em> Startup Map</em></span>
      </Link>
      <div className="site-links">
        <Link href="/startups">Directory</Link>
        <Link href="/hiring">Hiring</Link>
        <Link href="/news">News</Link>
        <Link href="/insights">Insights</Link>
        <Link href="/" className="submit-button">Open the map <span aria-hidden="true">↗</span></Link>
      </div>
    </nav>
  );
}

export function Breadcrumbs({ items }: { items: { name: string; path?: string }[] }) {
  return (
    <ol className="crumbs" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <li key={item.name}>{item.path && index < items.length - 1 ? <Link href={item.path}>{item.name}</Link> : <span aria-current="page">{item.name}</span>}</li>
      ))}
    </ol>
  );
}

/** Crawlable index of every hub page. Also rendered (visually hidden) on the map so search engines can reach the hubs from the home page. */
export function SiteFooter({ hidden = false }: { hidden?: boolean }) {
  const sectors = sectorList();
  const areas = areaList().filter((area) => area.name !== "Greater Chennai").slice(0, 24);
  return (
    <footer className={hidden ? "sr-only" : "site-footer"}>
      {!hidden && <SubscribeForm source="footer" />}
      <div className="site-footer-grid">
        <section>
          <h2>Startups by sector</h2>
          <ul>{sectors.map((sector) => <li key={sector.slug}><Link href={sectorPath(sector.name)}>{sector.name} startups</Link> <span>{sector.count}</span></li>)}</ul>
        </section>
        <section>
          <h2>Startups by neighbourhood</h2>
          <ul>{areas.map((area) => <li key={area.slug}><Link href={areaPath(area.name)}>{area.name}</Link> <span>{area.count}</span></li>)}</ul>
        </section>
        <section>
          <h2>Explore</h2>
          <ul>
            <li><Link href="/">Map of Chennai startups</Link></li>
            <li><Link href="/startups">Startup directory</Link></li>
            <li><Link href="/hiring">Startups hiring in Chennai</Link></li>
            <li><Link href="/funded">Funded startups in Chennai</Link></li>
            {incubatorList().map((incubator) => <li key={incubator.slug}><Link href={incubatorPath(incubator.slug)}>{incubator.title}</Link></li>)}
            <li><Link href="/news">Chennai startup news</Link></li>
            <li><Link href="/insights">Chennai startup ecosystem in numbers</Link></li>
            <li><Link href="/submit">Add a startup</Link></li>
            <li><Link href="/advertise">Promote your startup</Link></li>
          </ul>
          <h2>Data</h2>
          <ul>
            <li><a href="/startups.csv">Download all startups (CSV)</a></li>
            <li><a href="/startups.json">Startups as JSON</a></li>
            <li><a href="/llms.txt">llms.txt for AI assistants</a></li>
          </ul>
        </section>
      </div>
      <p className="site-footer-note">Chennai Startup Map lists startups checked by hand. Updated {UPDATED_LABEL}. Made in Chennai by <Link href="/creators">Santhiya &amp; Yogeshwar</Link>.</p>
    </footer>
  );
}
