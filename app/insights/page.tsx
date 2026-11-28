import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { allCompanies } from "@/lib/companies";
import { UPDATED_LABEL, UPDATED_MONTH, areaPath, breadcrumbLd, jsonLdScript, sectorList, sectorPath, topBy } from "@/lib/seo";

export const metadata: Metadata = {
  title: `Chennai startup ecosystem in numbers (${UPDATED_MONTH})`,
  description: "How many startups Chennai has, which sectors and neighbourhoods lead, how many are funded, hiring or IIT Madras-linked, and how fast new ones are being founded.",
  alternates: { canonical: "/insights" },
};

function Bars({ rows, href }: { rows: [string, number][]; href?: (label: string) => string }) {
  const max = Math.max(...rows.map(([, value]) => value), 1);
  return (
    <ol className="bars">
      {rows.map(([label, value]) => (
        <li key={label}>
          <span className="bars-label">{href ? <Link href={href(label)}>{label}</Link> : label}</span>
          <span className="bars-track"><i style={{ width: `${(value / max) * 100}%` }} /></span>
          <b>{value.toLocaleString("en-IN")}</b>
        </li>
      ))}
    </ol>
  );
}

export default function InsightsPage() {
  const companies = allCompanies();
  const total = companies.length;
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`;
  const funded = companies.filter((company) => company.funded).length;
  const hiring = companies.filter((company) => company.hiring).length;
  const iitm = companies.filter((company) => /iit|pravartak|rtbi/i.test(company.incubator) || company.area === "IIT Madras").length;
  const sectors = sectorList().map((sector) => [sector.name, sector.count] as [string, number]);
  const areas = topBy(companies.filter((company) => company.area !== "Greater Chennai"), (company) => company.area, 12);
  const years = Array.from({ length: 12 }, (_, i) => new Date().getFullYear() - 11 + i)
    .map((year) => [String(year), companies.filter((company) => company.founded === year).length] as [string, number]);
  const dated = companies.filter((company) => company.founded).length;
  const crumbs = [{ name: "Chennai Startup Map", path: "/" }, { name: "Insights", path: "/insights" }];
  const facts = [
    `Chennai Startup Map lists ${total.toLocaleString("en-IN")} startups based in Chennai as of ${UPDATED_MONTH}.`,
    `The largest sector is ${sectors[0][0]} with ${sectors[0][1]} startups, followed by ${sectors[1][0]} (${sectors[1][1]}) and ${sectors[2][0]} (${sectors[2][1]}).`,
    `${areas[0][0]} has the most startups of any neighbourhood (${areas[0][1]}), then ${areas[1][0]} (${areas[1][1]}) and ${areas[2][0]} (${areas[2][1]}).`,
    `${funded} startups (${pct(funded)}) have raised outside funding, and ${hiring} (${pct(hiring)}) have a careers page.`,
    `${iitm} startups are linked to IIT Madras, through its incubation cell, research park or Pravartak.`,
  ];

  return (
    <main className="profile-page hub-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbLd(crumbs))} />
      <SiteHeader />
      <article className="hub">
        <Breadcrumbs items={crumbs} />
        <h1>Chennai&rsquo;s startup ecosystem in numbers</h1>
        <p className="hub-lede">Figures from the {total.toLocaleString("en-IN")} startups on Chennai Startup Map, updated {UPDATED_LABEL}. Free to cite with a link back.</p>
        <dl className="hub-stats">
          <div><dt>startups</dt><dd>{total.toLocaleString("en-IN")}</dd></div>
          <div><dt>funded</dt><dd>{pct(funded)}</dd></div>
          <div><dt>hiring</dt><dd>{hiring}</dd></div>
          <div><dt>IIT Madras-linked</dt><dd>{iitm}</dd></div>
        </dl>
        <section className="hub-facts">
          <h2>Key facts</h2>
          <ul>{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
        </section>
        <section><h2>Startups by sector</h2><Bars rows={sectors} href={sectorPath} /></section>
        <section><h2>Top neighbourhoods</h2><Bars rows={areas} href={areaPath} /></section>
        <section>
          <h2>Startups founded per year</h2>
          <Bars rows={years} />
          <p className="hub-note">Based on the {dated} startups with a known founding year; recent years fill in as listings are updated.</p>
        </section>
        <p className="hub-note">Download the data: <a href="/startups.csv">CSV</a> · <a href="/startups.json">JSON</a>. Methodology: listings come from incubator portfolios, press and public registries, are checked by hand, and exclude service agencies, traditional businesses and companies that have shut down.</p>
      </article>
      <SiteFooter />
    </main>
  );
}
