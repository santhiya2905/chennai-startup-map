import type { Metadata } from "next";
import CompanyGrid from "@/components/company-grid";
import { Breadcrumbs, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { allCompanies } from "@/lib/companies";
import { UPDATED_MONTH, breadcrumbLd, itemListLd, jsonLdScript, sectorList } from "@/lib/seo";

export function generateMetadata(): Metadata {
  const count = allCompanies().filter((company) => company.hiring).length;
  return {
    title: `${count} Chennai startups hiring now (${UPDATED_MONTH})`,
    description: `Jobs at Chennai startups: ${count} companies with open careers pages across AI, SaaS, fintech, deeptech, EV and more. Go straight to each startup's careers page.`,
    alternates: { canonical: "/hiring" },
  };
}

export default function HiringPage() {
  const hiring = allCompanies().filter((company) => company.hiring);
  const crumbs = [{ name: "Chennai Startup Map", path: "/" }, { name: "Hiring", path: "/hiring" }];
  const bySector = sectorList().map((sector) => ({ ...sector, companies: hiring.filter((company) => company.sector === sector.name) })).filter((sector) => sector.companies.length);
  return (
    <main className="profile-page hub-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([breadcrumbLd(crumbs), itemListLd("Chennai startups hiring", hiring)])} />
      <SiteHeader />
      <article className="hub">
        <Breadcrumbs items={crumbs} />
        <h1>Chennai startups that are hiring</h1>
        <p className="hub-lede">{hiring.length} startups on the map have a careers page or a recent hiring post. Open a startup to go straight to its roles. Openings change fast, so check the company&rsquo;s page for what&rsquo;s live today.</p>
        <ul className="hub-chips">
          {bySector.map((sector) => <li key={sector.slug}><a href={`#${sector.slug}`}>{sector.name} <span>{sector.companies.length}</span></a></li>)}
        </ul>
        {bySector.map((sector) => (
          <section key={sector.slug} id={sector.slug}>
            <h2>{sector.name} startups hiring</h2>
            <CompanyGrid companies={sector.companies} showSector={false} />
          </section>
        ))}
      </article>
      <SiteFooter />
    </main>
  );
}
