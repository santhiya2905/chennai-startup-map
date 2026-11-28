import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompanyGrid from "@/components/company-grid";
import { Breadcrumbs, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { allCompanies } from "@/lib/companies";
import {
  UPDATED_MONTH, areaPath, breadcrumbLd, faqLd, incubatorList, incubatorPath, itemListLd, jsonLdScript, listFormat, sectorList, sectorPath, topBy,
} from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => incubatorList().map((incubator) => ({ incubator: incubator.slug }));

type Props = { params: Promise<{ incubator: string }> };

function data(slug: string) {
  const incubator = incubatorList().find((item) => item.slug === slug);
  if (!incubator) return null;
  return { incubator, companies: allCompanies().filter((company) => company.incubator === incubator.match) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = data((await params).incubator);
  if (!found) return {};
  const { incubator, companies } = found;
  return {
    title: `${companies.length} ${incubator.title} in Chennai (${UPDATED_MONTH})`,
    description: `${companies.length} startups incubated at ${incubator.name}, by sector, with what they build, funding and who's hiring. ${incubator.intro.split(". ")[0]}.`.slice(0, 300),
    alternates: { canonical: incubatorPath(incubator.slug) },
  };
}

export default async function IncubatorPage({ params }: Props) {
  const found = data((await params).incubator);
  if (!found) notFound();
  const { incubator, companies } = found;
  const hiring = companies.filter((company) => company.hiring);
  const funded = companies.filter((company) => company.funded);
  const sectors = sectorList()
    .map((sector) => ({ ...sector, companies: companies.filter((company) => company.sector === sector.name) }))
    .filter((sector) => sector.companies.length)
    .sort((a, b) => b.companies.length - a.companies.length);
  const areas = topBy(companies.filter((company) => company.area !== "Greater Chennai"), (company) => company.area, 3);
  const faqs = [
    { q: `How many startups has ${incubator.name} incubated in Chennai?`, a: `Chennai Startup Map lists ${companies.length} startups linked to ${incubator.name} as of ${UPDATED_MONTH}. ${funded.length} have raised funding and ${hiring.length} have a careers page.` },
    { q: `What do ${incubator.name} startups work on?`, a: `The biggest groups are ${listFormat(sectors.slice(0, 4).map((sector) => `${sector.name} (${sector.companies.length})`))}.` },
    { q: `Which ${incubator.name} startups are well known?`, a: `Notable names include ${listFormat(companies.slice(0, 8).map((company) => company.name))}.` },
    ...(hiring.length ? [{ q: `Which ${incubator.name} startups are hiring?`, a: `${listFormat(hiring.slice(0, 10).map((company) => company.name))}${hiring.length > 10 ? `, and ${hiring.length - 10} more` : ""} have careers pages.` }] : []),
  ];
  const crumbs = [{ name: "Chennai Startup Map", path: "/" }, { name: "Directory", path: "/startups" }, { name: incubator.title, path: incubatorPath(incubator.slug) }];

  return (
    <main className="profile-page hub-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([breadcrumbLd(crumbs), itemListLd(`${incubator.title} in Chennai`, companies), faqLd(faqs)])} />
      <SiteHeader />
      <article className="hub">
        <Breadcrumbs items={crumbs} />
        <h1>{incubator.title} in Chennai</h1>
        <p className="hub-lede">{incubator.intro} <a href={incubator.url} rel="noopener">Visit {incubator.name}</a>.</p>
        <dl className="hub-stats">
          <div><dt>startups</dt><dd>{companies.length}</dd></div>
          <div><dt>raised funding</dt><dd>{funded.length}</dd></div>
          <div><dt>hiring</dt><dd>{hiring.length}</dd></div>
          {areas[0] && <div><dt>top neighbourhood</dt><dd><Link href={areaPath(areas[0][0])}>{areas[0][0]}</Link></dd></div>}
        </dl>
        <ul className="hub-chips">
          {sectors.map((sector) => <li key={sector.slug}><a href={`#${sector.slug}`}>{sector.name} <span>{sector.companies.length}</span></a></li>)}
        </ul>
        {sectors.map((sector) => (
          <section key={sector.slug} id={sector.slug}>
            <h2><Link href={sectorPath(sector.name)}>{sector.name}</Link> startups from {incubator.name}</h2>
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
