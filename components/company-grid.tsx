import Link from "next/link";
import CompanyLogo from "./company-logo";
import type { CompanyDetail } from "@/lib/shared";

export default function CompanyGrid({ companies, showSector = true, showArea = true }: { companies: CompanyDetail[]; showSector?: boolean; showArea?: boolean }) {
  return (
    <ul className="hub-grid">
      {companies.map((company) => (
        <li key={company.slug}>
          <Link href={`/company/${company.slug}`} className="hub-card">
            <CompanyLogo name={company.name} logo={company.logo} />
            <span className="hub-card-copy">
              <b>{company.name}</b>
              <em>{company.tagline || company.blurb || `${company.sector} startup`}</em>
              <span className="hub-card-meta">
                {showSector && <span>{company.sector}</span>}
                {showArea && <span>{company.area}</span>}
                {company.hiring && <span className="is-hiring">Hiring</span>}
                {company.scaleup && <span>Scaleup</span>}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
