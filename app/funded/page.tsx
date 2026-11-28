import type { Metadata } from "next";
import Link from "next/link";
import CompanyGrid from "@/components/company-grid";
import { Breadcrumbs, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { allCompanies } from "@/lib/companies";
import { UPDATED_MONTH, breadcrumbLd, faqLd, itemListLd, jsonLdScript, listFormat, sectorList, sectorPath } from "@/lib/seo";

const funded = () => allCompanies().filter((company) => company.funded);

export function generateMetadata(): Metadata {
  const count = funded().length;
  return {
    title: `${count} funded startups in Chennai (${UPDATED_MONTH})`,
    description: `Chennai startups that have raised money: ${count} companies with seed, Series A and later rounds, angel cheques, government grants or a public listing, by sector.`,
    alternates: { canonical: "/funded" },
  };
}

export default function FundedPage() {
  const companies = funded();
  const crumbs = [{ name: "Chennai Startup Map", path: "/" }, { name: "Directory", path: "/startups" }, { name: "Funded startups", path: "/funded" }];
  const bySector = sectorList()
    .map((sector) => ({ ...sector, companies: companies.filter((company) => company.sector === sector.name) }))
    .filter((sector) => sector.companies.length)
    .sort((a, b) => b.companies.length - a.companies.length);
  const faqs = [
    { q: "How many funded startups are there in Chennai?", a: `Chennai Startup Map lists ${companies.length} Chennai startups with disclosed funding as of ${UPDATED_MONTH}: venture rounds, angel investment, government grants or a stock-market listing.` },
    { q: "Which sectors in Chennai raise the most funding?", a: `By number of funded startups: ${listFormat(bySector.slice(0, 4).map((sector) => `${sector.name} (${sector.companies.length})`))}.` },
    { q: "Which Chennai startups have raised funding?", a: `Well-known funded startups include ${listFormat(companies.slice(0, 10).map((company) => company.name))}.` },
  ];
  return (
    <main className="profile-page hub-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([breadcrumbLd(crumbs), itemListLd("Funded startups in Chennai", companies), faqLd(faqs)])} />
      <SiteHeader />
      <article className="hub">
        <Breadcrumbs items={crumbs} />
        <h1>Funded startups in Chennai</h1>
        <p className="hub-lede">{companies.length} startups on the map have disclosed funding: venture rounds, angel cheques, grants such as TANSEED and the Startup India Seed Fund, or a public listing. Each profile shows the round and its source. Amounts are as reported; we don&rsquo;t add rounds up.</p>
        <ul className="hub-chips">
          {bySector.map((sector) => <li key={sector.slug}><a href={`#${sector.slug}`}>{sector.name} <span>{sector.companies.length}</span></a></li>)}
        </ul>
        {bySector.map((sector) => (
          <section key={sector.slug} id={sector.slug}>
            <h2>Funded <Link href={sectorPath(sector.name)}>{sector.name}</Link> startups</h2>
            <CompanyGrid companies={sector.companies} showSector={false} />
          </section>
        ))}
        <section className="hub-faq">
          <h2>Questions</h2>
          {faqs.map((faq) => <details key={faq.q} open><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
        </section>
      </article>
      <SiteFooter />
    </main>
  );
}
