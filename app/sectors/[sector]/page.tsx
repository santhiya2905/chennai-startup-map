import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompanyGrid from "@/components/company-grid";
import { Breadcrumbs, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { allCompanies } from "@/lib/companies";
import {
  SECTOR_INTROS, UPDATED_MONTH, areaPath, breadcrumbLd, faqLd, getSector, itemListLd, jsonLdScript, listFormat, sectorList, sectorPath, topBy,
} from "@/lib/seo";
import { slugifySector } from "@/lib/shared";

export const dynamicParams = false;
export const generateStaticParams = () => sectorList().map((sector) => ({ sector: sector.slug }));

type Props = { params: Promise<{ sector: string }> };

function data(slug: string) {
  const sector = getSector(slug);
  if (!sector) return null;
  const companies = allCompanies().filter((company) => company.sector === sector.name);
  return { sector, companies };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = data((await params).sector);
  if (!found) return {};
  const { sector, companies } = found;
  return {
    title: `${companies.length} ${sector.name} startups in Chennai (${UPDATED_MONTH})`,
    description: `${companies.length} ${sector.name} startups based in Chennai, with what they do, where they are, funding and who's hiring. ${SECTOR_INTROS[sector.name]?.split(". ")[0] ?? ""}.`.slice(0, 300),
    alternates: { canonical: sectorPath(sector.name) },
  };
}

export default async function SectorPage({ params }: Props) {
  const found = data((await params).sector);
  if (!found) notFound();
  const { sector, companies } = found;
  const hiring = companies.filter((company) => company.hiring);
  const funded = companies.filter((company) => company.funded);
  const areas = topBy(companies.filter((company) => company.area !== "Greater Chennai"), (company) => company.area, 5);
  const notable = companies.slice(0, 6).map((company) => company.name);
  const faqs = [
    { q: `How many ${sector.name} startups are there in Chennai?`, a: `Chennai Startup Map lists ${companies.length} ${sector.name} startups in Chennai as of ${UPDATED_MONTH}. ${funded.length} of them have raised funding and ${hiring.length} have a careers page.` },
    { q: `Which ${sector.name} startups in Chennai are well known?`, a: `Notable ${sector.name} companies in Chennai include ${listFormat(notable)}.` },
    ...(areas.length ? [{ q: `Where are ${sector.name} startups in Chennai located?`, a: `Most are in ${listFormat(areas.map(([area, count]) => `${area} (${count})`))}.` }] : []),
    { q: `Which ${sector.name} startups in Chennai are hiring?`, a: hiring.length ? `${listFormat(hiring.slice(0, 10).map((company) => company.name))}${hiring.length > 10 ? `, and ${hiring.length - 10} more` : ""} have careers pages.` : `None of the ${sector.name} startups on the map list a careers page right now.` },
  ];
  const crumbs = [{ name: "Chennai Startup Map", path: "/" }, { name: "Directory", path: "/startups" }, { name: `${sector.name} startups`, path: sectorPath(sector.name) }];

  return (
    <main className="profile-page hub-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([breadcrumbLd(crumbs), itemListLd(`${sector.name} startups in Chennai`, companies), faqLd(faqs)])} />
      <SiteHeader />
      <article className="hub">
        <Breadcrumbs items={crumbs} />
        <h1>{sector.name} startups in Chennai</h1>
        <p className="hub-lede">{SECTOR_INTROS[sector.name]}</p>
        <dl className="hub-stats">
          <div><dt>startups</dt><dd>{companies.length}</dd></div>
          <div><dt>raised funding</dt><dd>{funded.length}</dd></div>
          <div><dt>hiring</dt><dd>{hiring.length}</dd></div>
          {areas[0] && <div><dt>top neighbourhood</dt><dd><Link href={areaPath(areas[0][0])}>{areas[0][0]}</Link></dd></div>}
        </dl>
        <p className="hub-actions">
          <Link href={`/?sector=${slugifySector(sector.name)}`} className="submit-button">See them on the map <span aria-hidden="true">↗</span></Link>
        </p>
        <h2>All {companies.length} {sector.name} startups</h2>
        <CompanyGrid companies={companies} showSector={false} />
        <section className="hub-faq">
          <h2>Questions</h2>
          {faqs.map((faq) => <details key={faq.q} open><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
        </section>
      </article>
      <SiteFooter />
    </main>
  );
}
