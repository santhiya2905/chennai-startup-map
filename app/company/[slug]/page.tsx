import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BadgeEmbed from "@/components/badge-embed";
import CompanyLogo from "@/components/company-logo";
import { allCompanies, getCompany, relatedCompanies } from "@/lib/companies";
import { SITE_URL } from "@/lib/site";
import { Breadcrumbs, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { areaPath, breadcrumbLd, companySummary, incubatorOf, incubatorPath, isIndexable, jsonLdScript, sectorPath } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return allCompanies().map((company) => ({ slug: company.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const company = getCompany((await params).slug);
  if (!company) return {};
  const summary = company.tagline || company.blurb || `${company.sector} startup in ${company.area}, Chennai.`;
  return {
    title: `${company.name}: ${company.sector} startup in ${company.area}, Chennai`,
    description: summary,
    alternates: { canonical: `/company/${company.slug}` },
    robots: isIndexable(company) ? undefined : { index: false, follow: true },
    openGraph: { title: `${company.name} on Chennai Startup Map`, description: summary, url: `/company/${company.slug}` },
  };
}

export default async function CompanyPage({ params }: Params) {
  const company = getCompany((await params).slug);
  if (!company) notFound();
  const related = relatedCompanies(company);
  const incubator = incubatorOf(company.incubator);
  const facts: [string, string, string?][] = ([
    ["Sector", company.sector, sectorPath(company.sector)],
    ["Neighbourhood", company.area, areaPath(company.area)],
    ["Founded", company.founded ? String(company.founded) : ""],
    ["Founders", company.founders],
    ["Team size", company.teamSize],
    ["Funding", company.funding],
    ["Incubator", company.incubator, incubator ? incubatorPath(incubator.slug) : undefined],
  ] as [string, string, string?][]).filter(([, value]) => value);

  const crumbs = [
    { name: "Chennai Startup Map", path: "/" },
    { name: `${company.sector} startups`, path: sectorPath(company.sector) },
    { name: company.name, path: `/company/${company.slug}` },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.name,
    ...(company.legalName && { legalName: company.legalName }),
    description: company.tagline || company.description || undefined,
    url: company.website || undefined,
    ...(company.logo && { logo: `${SITE_URL}${company.logo}` }),
    ...(company.founded && { foundingDate: String(company.founded) }),
    address: { "@type": "PostalAddress", addressLocality: company.area, addressRegion: "Tamil Nadu", addressCountry: "IN" },
    ...(company.lat != null && { geo: { "@type": "GeoCoordinates", latitude: company.lat, longitude: company.lng } }),
  };

  return (
    <main className="profile-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript([jsonLd, breadcrumbLd(crumbs)])} />
      <SiteHeader />

      <div className="profile">
        <div className="profile-crumbs"><Breadcrumbs items={crumbs} /></div>
        <article className="profile-main">
          <CompanyLogo name={company.name} logo={company.logo} />
          <p className="eyebrow"><Link href={sectorPath(company.sector)}>{company.sector}</Link></p>
          <h1>{company.name}</h1>
          <p className="panel-location">⌖ <Link href={areaPath(company.area)}>{company.area}</Link>, Chennai{company.legalName && <> · {company.legalName}</>}</p>
          {company.tagline && <p className="panel-tagline">{company.tagline}</p>}
          {company.description && company.description !== company.tagline && <p className="panel-description">{company.description}</p>}
          <p className="profile-summary">{companySummary(company)}</p>
          {company.hiringNote && <p className="panel-hiring"><b>Hiring</b> {company.hiringNote}</p>}
          <div className="panel-links">
            {company.website && <a href={company.website} target="_blank" rel="noopener noreferrer">Visit website <span aria-hidden="true">↗</span></a>}
            {company.careersUrl && <a className="secondary" href={company.careersUrl} target="_blank" rel="noopener noreferrer">Careers</a>}
            {company.lat != null && <Link className="secondary" href={`/?c=${company.slug}`}>See on the map</Link>}
          </div>
          {!company.website && <p className="panel-note">No working website on record.</p>}
        </article>

        <aside className="profile-side">
          <section>
            <h2>Details</h2>
            <dl className="facts" style={{ marginTop: 0 }}>
              {facts.map(([label, value, href]) => <div key={label}><dt>{label}</dt><dd>{href ? <Link href={href}>{value}</Link> : value}</dd></div>)}
            </dl>
            <p className="panel-sources">
              {company.sources.length > 0 && <>Source: {company.sources.map((source, i) => (
                <span key={source.url}>{i > 0 && ", "}<a href={source.url} target="_blank" rel="noopener noreferrer nofollow">{source.label}</a></span>
              ))}<br /></>}
              Something wrong or missing? <Link href={`/submit?company=${company.slug}`}>Suggest an edit</Link>
            </p>
          </section>
          <section>
            <h2>Is this your startup?</h2>
            <BadgeEmbed profileUrl={`${SITE_URL}/company/${company.slug}`} badgeUrl={`${SITE_URL}/badge.svg`} name={company.name} />
            <p className="panel-sources"><Link href={`/submit?company=${company.slug}`}>Update your listing</Link> · <Link href="/advertise">Promote it on the map</Link></p>
          </section>
          {related.length > 0 && (
            <section>
              <h2>More {company.sector} startups</h2>
              <ul className="mini-list">
                {related.map((other) => (
                  <li key={other.slug}>
                    <Link href={`/company/${other.slug}`} className="mini-link">
                      <CompanyLogo name={other.name} logo={other.logo} />
                      <span><b>{other.name}</b><em>{other.area}</em></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
      <SiteFooter />
    </main>
  );
}
