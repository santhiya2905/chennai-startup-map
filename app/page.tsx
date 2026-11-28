import type { Metadata } from "next";
import Explorer from "@/components/explorer";
import { SiteFooter } from "@/components/site-chrome";
import type { AdSlot } from "@/components/ad-dock";
import ads from "@/data/ads.json";
import { datasetStats, summaries } from "@/lib/companies";
import { SITE_NAME, UPDATED_AT, absolute, jsonLdScript, publisherLd } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export function generateMetadata(): Metadata {
  const { total } = datasetStats();
  return {
    title: { absolute: `${SITE_NAME}: ${total.toLocaleString("en-IN")} startups in Chennai on one map` },
    description: `Explore ${total.toLocaleString("en-IN")} Chennai startups on a map: SaaS, AI, fintech, deeptech, EV and IIT Madras spinouts. Filter by sector and neighbourhood, and see who's hiring.`,
    alternates: { canonical: "/" },
  };
}

export default function Home() {
  const stats = datasetStats();
  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, publisher: publisherLd,
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/?q={search_term_string}` }, "query-input": "required name=search_term_string" },
    },
    {
      "@context": "https://schema.org", "@type": "Dataset", name: "Chennai startups",
      description: `Directory of ${stats.total} startups based in Chennai, India, with sector, neighbourhood, description, website, founders, funding and hiring links.`,
      url: SITE_URL, license: "https://creativecommons.org/licenses/by/4.0/", creator: publisherLd, dateModified: UPDATED_AT.toISOString(),
      spatialCoverage: { "@type": "Place", name: "Chennai, Tamil Nadu, India" },
      distribution: [
        { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: absolute("/startups.json") },
        { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: absolute("/startups.csv") },
      ],
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <h1 className="sr-only">{SITE_NAME}: {stats.total.toLocaleString("en-IN")} startups in Chennai</h1>
      <SiteFooter hidden />
      <Explorer companies={summaries()} stats={stats} ads={{ slots: ads.slots as AdSlot[], contact: ads.contact, price: ads.price, listPrice: ads.listPrice, offerLabel: ads.offerLabel }} />
    </>
  );
}
