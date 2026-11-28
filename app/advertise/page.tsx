import type { Metadata } from "next";
import Link from "next/link";
import AdvertiseForm from "@/components/advertise-form";
import ads from "@/data/ads.json";
import { allCompanies } from "@/lib/companies";
import { UPDATED_MONTH, sectorList, areaList } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Promote your startup on the Chennai Startup Map",
  description: "Put your logo on the map Chennai's founders, engineers and investors use to explore the city's startups. ₹500 a month per slot.",
  alternates: { canonical: "/advertise" },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const FAQ = [
  ["What do I get?", "Your logo in one of five slots on the map's bottom bar, linking straight to your site. It's visible on every visit to the map, on desktop and mobile."],
  ["How do I pay?", "Send the form. We reply by email with UPI and bank-transfer details and an invoice. Your slot goes live within a day of payment."],
  ["Can I change the logo or link?", "Yes, as often as you like during your month. Reply to our email with the new one."],
  ["Is there a lock-in?", "No. Slots are month to month. Renew when the month ends, or let it lapse."],
  ["Who can promote?", "Startups, investors, incubators, events and tools for founders. We don't run ads for gambling, crypto schemes or anything misleading."],
];

export default async function AdvertisePage({ searchParams }: Props) {
  const params = await searchParams;
  const companies = allCompanies();
  const now = new Date();
  const slots = ads.slots.map((slot, index) => {
    const sponsor = slot.sponsor as { name: string; until?: string } | null;
    const taken = Boolean(sponsor && (!sponsor.until || new Date(sponsor.until) > now));
    return { id: slot.id, label: `Slot ${index + 1}`, taken, takenBy: taken ? sponsor?.name ?? "" : "" };
  });
  const open = slots.filter((slot) => !slot.taken).length;
  const visitors = ads.audience?.monthlyVisitors as number | null | undefined;

  const stats = [
    ...(visitors ? [{ value: visitors.toLocaleString("en-IN"), label: "visitors a month" }] : []),
    { value: companies.length.toLocaleString("en-IN"), label: "Chennai startups on the map" },
    { value: companies.filter((company) => company.hiring).length.toLocaleString("en-IN"), label: "startups hiring right now" },
    { value: String(sectorList().length), label: "sectors, from SaaS to space" },
    { value: String(areaList().length), label: "neighbourhoods mapped" },
    { value: companies.filter((company) => company.funded).length.toLocaleString("en-IN"), label: "funded startups" },
    { value: "₹500", label: ads.offerLabel ? `a month at launch, normally ${ads.listPrice.replace(/\s*\/.*$/, "")}` : "a month per slot, no lock-in" },
  ].slice(0, 6);

  const initialSlot = typeof params.slot === "string" && slots.some((slot) => slot.id === params.slot && !slot.taken)
    ? params.slot : slots.find((slot) => !slot.taken)?.id ?? "";

  return (
    <main className="ad-page">
      <nav className="profile-nav">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span className="brand-copy"><b>Chennai</b><em> Startup Map</em></span>
        </Link>
        <Link href="/" className="ad-nav-link">Back to the map</Link>
      </nav>

      <div className="ad-layout">
        <section className="ad-pitch">
          <p className="eyebrow">Promote your startup</p>
          <h1>Get seen by the people building Chennai&rsquo;s startups.</h1>
          <p className="ad-lede">
            Founders scouting the ecosystem, engineers looking for their next job, and investors mapping deal flow all start here.
            Put your logo where they look, for ₹500 a month{ads.offerLabel ? ` (launch price; normally ${ads.listPrice.replace(/\s*\/.*$/, "")})` : ""}.
          </p>

          <dl className="ad-stats">
            {stats.map((stat) => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
          </dl>
          <p className="ad-stats-note">Directory figures as of {UPDATED_MONTH}.</p>

          <section className="ad-block">
            <h2>Who sees your slot</h2>
            <ul className="ad-audience">
              <li><b>Engineers and designers</b> browsing who&rsquo;s hiring in Chennai: a fit for hiring brands and developer tools.</li>
              <li><b>Founders</b> sizing up the ecosystem: a fit for SaaS, services, coworking and events.</li>
              <li><b>Investors and incubators</b> scouting startups by sector and neighbourhood.</li>
            </ul>
          </section>

          <section className="ad-block">
            <h2>How it works</h2>
            <ol className="ad-steps">
              <li><b>Pick a slot</b> and send the form. Takes a minute.</li>
              <li><b>Pay by UPI or bank transfer.</b> We email the details and an invoice.</li>
              <li><b>Go live within a day.</b> Your logo links straight to your site for the month.</li>
            </ol>
          </section>

          <section className="ad-block">
            <h2>Questions</h2>
            <div className="ad-faq">
              {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </div>
          </section>
        </section>

        <aside className="ad-side">
          <AdvertiseForm slots={slots} initialSlot={initialSlot} price={ads.price} listPrice={ads.offerLabel ? ads.listPrice : ""} offerLabel={ads.offerLabel ?? ""} openCount={open} />
        </aside>
      </div>
    </main>
  );
}
