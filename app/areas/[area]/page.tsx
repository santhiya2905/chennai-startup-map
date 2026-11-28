import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompanyGrid from "@/components/company-grid";
import { Breadcrumbs, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { allCompanies } from "@/lib/companies";
import { UPDATED_MONTH, areaList, areaPath, breadcrumbLd, faqLd, getArea, itemListLd, jsonLdScript, listFormat, sectorPath, topBy } from "@/lib/seo";

export const dynamicParams = false;
export const generateStaticParams = () => areaList().map((area) => ({ area: area.slug }));

type Props = { params: Promise<{ area: string }> };

function data(slug: string) {
  const area = getArea(slug);
  if (!area) return null;
  return { area, companies: allCompanies().filter((company) => company.area === area.name) };
}

const label = (name: string) => (name === "Greater Chennai" ? "Chennai" : `${name}, Chennai`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = data((await params).area);
  if (!found) return {};
  const { area, companies } = found;
  const sectors = topBy(companies, (company) => company.sector, 3).map(([sector]) => sector);
  return {
    title: `${companies.length} startups in ${label(area.name)} (${UPDATED_MONTH})`,
    description: `Startups based in ${label(area.name)}: ${companies.length} companies across ${listFormat(sectors)} and more. See what they build and who's hiring.`,
    alternates: { canonical: areaPath(area.name) },
    robots: companies.length < 3 ? { index: false, follow: true } : undefined,
  };
}

export default async function AreaPage({ params }: Props) {
  const found = data((await params).area);
  if (!found) notFound();
  const { area, companies } = found;
  const sectors = topBy(companies, (company) => company.sector, 6);
  const hiring = companies.filter((company) => company.hiring);
  const funded = companies.filter((company) => company.funded);
  const faqs = [
    { q: `How many startups are in ${label(area.name)}?`, a: `Chennai Startup Map lists ${companies.length} startups in ${label(area.name)} as of ${UPDATED_MONTH}.` },
    { q: `What kind of startups are in ${label(area.name)}?`, a: `The biggest groups are ${listFormat(sectors.slice(0, 4).map(([sector, count]) => `${sector} (${count})`))}.` },
    { q: `Which startups in ${label(area.name)} are hiring?`, a: hiring.length ? `${listFormat(hiring.slice(0, 10).map((company) => company.name))}${hiring.length > 10 ? `, and ${hiring.length - 10} more` : ""} have careers pages.` : `None of the startups here list a careers page right now.` },
  ];
  const crumbs = [{ name: "Chennai Startup Map", path: "/" }, { name: "Directory", path: "/startups" }, { name: area.name, path: areaPath(area.name) }];

  return (
    <main className="profile-page hub-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([breadcrumbLd(crumbs), itemListLd(`Startups in ${label(area.name)}`, companies), faqLd(faqs)])} />
      <SiteHeader />
      <article className="hub">
        <Breadcrumbs items={crumbs} />
        <h1>Startups in {label(area.name)}</h1>
        <p className="hub-lede">
          {companies.length} startups are based in {label(area.name)}
          {sectors.length > 0 && <>, mostly in {listFormat(sectors.slice(0, 3).map(([sector]) => sector))}</>}. {funded.length} have raised funding and {hiring.length} are hiring.
        </p>
        <ul className="hub-chips">
          {sectors.map(([sector, count]) => <li key={sector}><Link href={sectorPath(sector)}>{sector} <span>{count}</span></Link></li>)}
        </ul>
        <p className="hub-actions">
          <Link href={`/?area=${encodeURIComponent(area.name)}`} className="submit-button">See them on the map <span aria-hidden="true">↗</span></Link>
        </p>
        <h2>All {companies.length} startups in {area.name}</h2>
        <CompanyGrid companies={companies} showArea={false} />
        <section className="hub-faq">
          <h2>Questions</h2>
          {faqs.map((faq) => <details key={faq.q} open><summary>{faq.q}</summary><p>{faq.a}</p></details>)}
        </section>
      </article>
      <SiteFooter />
    </main>
  );
}
