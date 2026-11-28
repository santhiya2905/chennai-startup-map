import type { Metadata } from "next";
import Link from "next/link";
import CompanyGrid from "@/components/company-grid";
import { Breadcrumbs, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { allCompanies } from "@/lib/companies";
import { UPDATED_MONTH, areaList, areaPath, breadcrumbLd, itemListLd, jsonLdScript, sectorList, sectorPath, incubatorList, incubatorPath } from "@/lib/seo";

export function generateMetadata(): Metadata {
  const total = allCompanies().length;
  return {
    title: `Chennai startup directory: ${total.toLocaleString("en-IN")} startups by sector and neighbourhood`,
    description: `Browse ${total.toLocaleString("en-IN")} Chennai startups by sector (AI, SaaS, fintech, deeptech, EV, healthtech) and by neighbourhood (Taramani, Guindy, OMR, Perungudi and more). Updated ${UPDATED_MONTH}.`,
    alternates: { canonical: "/startups" },
  };
}

export default function DirectoryPage() {
  const companies = allCompanies();
  const notable = companies.filter((company) => company.scaleup || company.funded).slice(0, 36);
  const crumbs = [{ name: "Chennai Startup Map", path: "/" }, { name: "Directory", path: "/startups" }];
  return (
    <main className="profile-page hub-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([breadcrumbLd(crumbs), itemListLd("Notable Chennai startups", notable)])} />
      <SiteHeader />
      <article className="hub">
        <Breadcrumbs items={crumbs} />
        <h1>The Chennai startup directory</h1>
        <p className="hub-lede">{companies.length.toLocaleString("en-IN")} startups building from Chennai, each checked by hand. Browse by sector or neighbourhood, or open the map to explore by location.</p>
        <h2>By sector</h2>
        <ul className="hub-tiles">
          {sectorList().map((sector) => (
            <li key={sector.slug}><Link href={sectorPath(sector.name)} style={{ "--dot": sector.color } as React.CSSProperties}><b>{sector.name}</b><span>{sector.count} startups</span></Link></li>
          ))}
        </ul>
        <h2>By neighbourhood</h2>
        <ul className="hub-chips">
          {areaList().filter((area) => area.count >= 3).map((area) => <li key={area.slug}><Link href={areaPath(area.name)}>{area.name} <span>{area.count}</span></Link></li>)}
        </ul>
        <h2>By incubator and stage</h2>
        <ul className="hub-chips">
          {incubatorList().map((incubator) => <li key={incubator.slug}><Link href={incubatorPath(incubator.slug)}>{incubator.title} <span>{incubator.count}</span></Link></li>)}
          <li><Link href="/funded">Funded startups <span>{companies.filter((company) => company.funded).length}</span></Link></li>
          <li><Link href="/hiring">Hiring now <span>{companies.filter((company) => company.hiring).length}</span></Link></li>
        </ul>
        <h2>Notable Chennai startups</h2>
        <CompanyGrid companies={notable} />
      </article>
      <SiteFooter />
    </main>
  );
}
