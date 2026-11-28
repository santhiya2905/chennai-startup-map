"use client";

import { track } from "@vercel/analytics";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import AdDock, { type AdSlot } from "./ad-dock";
import CompanyLogo from "./company-logo";
import NewsPanel from "./news-panel";
import type { MapBounds } from "./startup-map";
import {
  EMPTY_FILTERS, SECTORS, buildSearchIndex, filtersFromSearch, filtersToSearch, formatCount, matchesFilters, searchScore,
  sectorColor, type CompanyDetail, type CompanySummary, type Filters, type View,
} from "@/lib/shared";

const StartupMap = dynamic(() => import("./startup-map"), {
  ssr: false,
  loading: () => <div className="map-canvas map-loading">Drawing Chennai&rsquo;s startup ecosystem…</div>,
});

const PAGE = 72;
const FLAGS = [
  { key: "funded", label: "Funded" },
  { key: "incubated", label: "Incubated" },
  { key: "scaleup", label: "Scaleups" },
] as const;

type Props = {
  companies: CompanySummary[];
  stats: { total: number; mapped: number; areas: number };
  ads: { slots: AdSlot[]; contact: string; price: string; listPrice?: string; offerLabel?: string };
};

export default function Explorer({ companies, stats, ads }: Props) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [view, setView] = useState<View>("map");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [group, setGroup] = useState<string[] | null>(null);
  const [hiringOpen, setHiringOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const [mobile, setMobile] = useState(false);
  const urlReady = useRef(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const query = useDeferredValue(filters.q);

  const bySlug = useMemo(() => new Map(companies.map((company) => [company.slug, company])), [companies]);
  const byRank = useMemo(() => new Map(companies.map((company) => [company.rank, company])), [companies]);
  const index = useMemo(() => buildSearchIndex(companies), [companies]);
  const selected = selectedSlug ? bySlug.get(selectedSlug) ?? null : null;

  const searched = useMemo(() => {
    if (!query.trim()) return companies;
    return companies
      .map((company) => ({ company, score: searchScore(index, company.slug, query) }))
      .filter((item): item is { company: CompanySummary; score: number } => item.score != null)
      .sort((a, b) => b.score - a.score || b.company.rank - a.company.rank)
      .map((item) => item.company);
  }, [companies, index, query]);
  const results = useMemo(() => searched.filter((company) => matchesFilters(company, filters)), [searched, filters]);
  const [sort, setSort] = useState<"notable" | "newest" | "az">("notable");
  const sorted = useMemo(() => {
    if (sort === "az") return [...results].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "newest") return [...results].sort((a, b) => (b.founded ?? 0) - (a.founded ?? 0) || b.rank - a.rank);
    return results;
  }, [results, sort]);
  const mappedCount = useMemo(() => results.filter((company) => company.lat != null).length, [results]);
  const inView = useMemo(() => {
    if (!bounds) return null;
    return results.filter((company) => company.lat != null && company.lng != null
      && company.lat >= bounds.south && company.lat <= bounds.north && company.lng >= bounds.west && company.lng <= bounds.east).length;
  }, [bounds, results]);

  const sectorCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const company of searched) if (matchesFilters(company, filters, "sector")) counts.set(company.sector, (counts.get(company.sector) ?? 0) + 1);
    return counts;
  }, [searched, filters]);
  const areaCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const company of searched) if (matchesFilters(company, filters, "area")) counts.set(company.area, (counts.get(company.area) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }, [searched, filters]);
  const hiringCount = useMemo(() => companies.filter((company) => company.hiring).length, [companies]);
  const activeFilters = [filters.sector, filters.area, ...FLAGS.map(({ key }) => filters[key])].filter(Boolean).length;

  useEffect(() => setVisible(PAGE), [filters]);

  // URL <-> state. Filters replace the history entry; opening a company pushes one, so Back closes it.
  useEffect(() => {
    const apply = () => {
      const parsed = filtersFromSearch(window.location.search);
      setFilters(parsed.filters);
      setSelectedSlug(parsed.selected);
      setView(parsed.view);
      setGroup(null);
      if (parsed.filters.sector || parsed.filters.area || parsed.filters.funded || parsed.filters.incubated || parsed.filters.scaleup) setFiltersOpen(true);
    };
    apply();
    urlReady.current = true;
    const media = window.matchMedia("(max-width: 640px)");
    const onMedia = () => setMobile(media.matches);
    onMedia();
    media.addEventListener("change", onMedia);
    window.addEventListener("popstate", apply);
    return () => {
      window.removeEventListener("popstate", apply);
      media.removeEventListener("change", onMedia);
    };
  }, []);
  useEffect(() => {
    if (!urlReady.current) return;
    const next = `${window.location.pathname}${filtersToSearch(filters, selectedSlug, view)}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", next);
  }, [filters, selectedSlug, view]);

  const selectedRef = useRef(selectedSlug);
  selectedRef.current = selectedSlug;
  const viewRef = useRef(view);
  viewRef.current = view;
  const openCompany = useCallback((slug: string) => {
    if (selectedRef.current !== slug) {
      const current = filtersFromSearch(window.location.search);
      window.history.pushState(null, "", `${window.location.pathname}${filtersToSearch(current.filters, slug, viewRef.current)}`);
    }
    setSelectedSlug(slug);
    setGroup(null);
    setHiringOpen(false);
  }, []);
  const closeAll = useCallback(() => {
    setSelectedSlug(null);
    setGroup(null);
    setHiringOpen(false);
  }, []);
  const showGroup = useCallback((slugs: string[]) => {
    setSelectedSlug(null);
    setHiringOpen(false);
    setGroup(slugs);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = target.closest("input, textarea, select, [contenteditable]");
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === "Escape") {
        if (typing) (target as HTMLInputElement).blur();
        closeAll();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeAll]);

  const update = (patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setGroup(null);
  };

  const groupCompanies = useMemo(() => (group ?? []).map((slug) => bySlug.get(slug)).filter((item): item is CompanySummary => Boolean(item))
    .sort((a, b) => b.rank - a.rank), [bySlug, group]);

  const panelOpen = Boolean(selected || group || hiringOpen);
  const padding = useMemo(() => mobile
    ? { top: 120, right: 0, bottom: Math.round(window.innerHeight * 0.62) }
    : { top: 90, right: 430, bottom: 0 }, [mobile]);

  return (
    <main className="explorer-shell">
      <header className="toolbar-wrap">
        <div className="toolbar">
          <Link href="/" className="brand" aria-label="Chennai Startup Map home" onClick={() => { closeAll(); update(EMPTY_FILTERS); }}>
            <span className="brand-mark" aria-hidden="true">C</span>
            <span className="brand-copy"><b>Chennai</b><em> Startup Map</em></span>
          </Link>

          <label className="search-box">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m21 21-4.35-4.35m2.35-5.65a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" /></svg>
            <input
              ref={searchRef}
              type="search"
              placeholder="Search startups, products, sectors…"
              value={filters.q}
              onChange={(event) => update({ q: event.target.value })}
              aria-label="Search startups"
            />
            {filters.q ? <button className="clear-search" onClick={() => update({ q: "" })} aria-label="Clear search">×</button> : <kbd aria-hidden="true">/</kbd>}
          </label>

          <div className="toolbar-actions">
            <div className="view-toggle" role="group" aria-label="Choose view">
              <button className={view === "map" ? "active" : ""} aria-pressed={view === "map"} onClick={() => setView("map")}>Map</button>
              <button className={view === "grid" ? "active" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")}>Grid</button>
            </div>
            <button
              className={`jobs-button ${hiringOpen ? "active" : ""}`}
              onClick={() => { setSelectedSlug(null); setGroup(null); setHiringOpen((open) => !open); }}
              aria-expanded={hiringOpen}
            >
              <span className="jobs-icon" aria-hidden="true">◆</span><b>{formatCount(hiringCount)}</b><em> hiring</em>
            </button>
            <button className={`filter-toggle ${filtersOpen ? "active" : ""}`} onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10m-7 6h4" /></svg>
              Filters {activeFilters > 0 && <span>{activeFilters}</span>}
            </button>
            <Link className="submit-button" href="/submit">Add a company <span aria-hidden="true">↗</span></Link>
          </div>

          <div className={`filter-row ${filtersOpen ? "open" : ""}`}>
            <select value={filters.sector} onChange={(event) => update({ sector: event.target.value })} aria-label="Sector" className={filters.sector ? "is-set" : ""}>
              <option value="">All sectors</option>
              {SECTORS.filter(({ name }) => sectorCounts.get(name) || filters.sector === name).map(({ name }) => (
                <option key={name} value={name}>{name} ({formatCount(sectorCounts.get(name) ?? 0)})</option>
              ))}
            </select>
            <select value={filters.area} onChange={(event) => update({ area: event.target.value })} aria-label="Neighbourhood" className={filters.area ? "is-set" : ""}>
              <option value="">All neighbourhoods</option>
              {areaCounts.map(([area, count]) => <option key={area} value={area}>{area} ({formatCount(count)})</option>)}
            </select>
            {FLAGS.map(({ key, label }) => (
              <button key={key} className={`flag-chip ${filters[key] ? "active" : ""}`} aria-pressed={filters[key]} onClick={() => update({ [key]: !filters[key] })}>
                {label}
              </button>
            ))}
            {(activeFilters > 0 || filters.q) && <button className="clear-filters" onClick={() => update(EMPTY_FILTERS)}>Reset</button>}
            <p><b>{formatCount(results.length)}</b> startups · <b>{formatCount(mappedCount)}</b> mapped</p>
          </div>
        </div>
      </header>

      {view === "map" ? (
        <section className={`map-view ${panelOpen ? "panel-open" : ""}`} aria-label="Map of Chennai startups">
          <StartupMap companies={results} byRank={byRank} selected={selected} onSelect={openCompany} onGroup={showGroup} onBounds={setBounds} padding={padding} />
          <div className="map-pills">
            <div className="result-pill" aria-live="polite">
              <span className="pulse" />
              <b>{formatCount(results.length)}</b> startups
              {inView != null && inView !== mappedCount && <> · <b>{formatCount(inView)}</b> in view</>}
              {results.length > mappedCount && <button className="pill-link" onClick={() => setView("grid")}>{formatCount(results.length - mappedCount)} without a pin</button>}
            </div>
            <Link className="by-pill" href="/creators">by S &amp; Y</Link>
          </div>
          <AdDock slots={ads.slots} contact={ads.contact} price={ads.price} listPrice={ads.listPrice} offerLabel={ads.offerLabel} />
          {!panelOpen && <NewsPanel onOpenCompany={openCompany} />}
          {results.length === 0 && <EmptyState onClear={() => update(EMPTY_FILTERS)} />}
        </section>
      ) : (
        <section className="directory-view">
          <div className="dir-wrap">
            <header className="dir-head">
              <div>
                <h1>{results.length === stats.total ? `${formatCount(stats.total)} Chennai startups` : `${formatCount(results.length)} of ${formatCount(stats.total)} startups`}</h1>
                <p>Every listing checked by hand. Open one for details, or switch to the map to explore by location.</p>
              </div>
              <label className="dir-sort">
                <span>Sort</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}>
                  <option value="notable">Notable first</option>
                  <option value="newest">Newest first</option>
                  <option value="az">A–Z</option>
                </select>
              </label>
            </header>
            <div className="dir-chips" role="group" aria-label="Sector">
              <button className={!filters.sector ? "is-on" : ""} onClick={() => update({ sector: "" })}>All</button>
              {SECTORS.filter(({ name }) => sectorCounts.get(name) || filters.sector === name)
                .sort((a, b) => (sectorCounts.get(b.name) ?? 0) - (sectorCounts.get(a.name) ?? 0))
                .map(({ name, color }) => (
                  <button key={name} className={filters.sector === name ? "is-on" : ""} style={{ "--dot": color } as React.CSSProperties} onClick={() => update({ sector: filters.sector === name ? "" : name })}>
                    <i />{name}<span>{formatCount(sectorCounts.get(name) ?? 0)}</span>
                  </button>
                ))}
            </div>
            {sorted.length === 0 ? <EmptyState onClear={() => update(EMPTY_FILTERS)} /> : (
              <>
                <div className="dir-grid">
                  {sorted.slice(0, visible).map((company) => (
                    <a
                      key={company.slug}
                      href={`/company/${company.slug}`}
                      className={`dir-card ${company.slug === selectedSlug ? "is-active" : ""}`}
                      onClick={(event) => {
                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                        event.preventDefault();
                        openCompany(company.slug);
                      }}
                    >
                      <div className="dir-card-top">
                        <CompanyLogo name={company.name} logo={company.logo} />
                        <div>
                          <h2>{company.name}</h2>
                          <p><i style={{ background: sectorColor(company.sector) }} />{company.sector}</p>
                        </div>
                      </div>
                      {company.blurb && <p className="dir-card-blurb">{company.blurb}</p>}
                      <div className="dir-card-foot">
                        <span>⌖ {company.area}</span>
                        {company.hiring && <b className="is-hiring">Hiring</b>}
                        {company.funded && <b>Funded</b>}
                      </div>
                    </a>
                  ))}
                </div>
                {visible < sorted.length && (
                  <button className="load-more" onClick={() => setVisible((count) => count + PAGE)}>
                    Show {formatCount(Math.min(PAGE, sorted.length - visible))} more
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {selected && (
        <aside className="detail-panel" aria-label={`${selected.name} details`}>
          <button className="panel-close" onClick={() => setSelectedSlug(null)} aria-label="Close details">×</button>
          <CompanyView
            company={selected}
            onOpen={openCompany}
            related={companies}
            onShowOnMap={view === "grid" && selected.lat != null ? () => setView("map") : undefined}
          />
        </aside>
      )}

      {group && (
        <aside className="detail-panel" aria-label="Startups at this spot">
          <button className="panel-close" onClick={() => setGroup(null)} aria-label="Close">×</button>
          <p className="eyebrow">Same address</p>
          <h2 className="panel-title">{formatCount(groupCompanies.length)} startups at this spot</h2>
          <p className="panel-location">Usually a tech park or incubator, like IIT Madras Research Park.</p>
          <CompanyList companies={groupCompanies} onOpen={openCompany} />
        </aside>
      )}

      {hiringOpen && <HiringPanel companies={companies} onOpen={openCompany} onClose={() => setHiringOpen(false)} />}
    </main>
  );
}

function CompanyList({ companies, onOpen }: { companies: CompanySummary[]; onOpen: (slug: string) => void }) {
  return (
    <ul className="mini-list">
      {companies.map((company) => (
        <li key={company.slug}>
          <button onClick={() => onOpen(company.slug)}>
            <CompanyLogo name={company.name} logo={company.logo} />
            <span>
              <b>{company.name}</b>
              <em>{company.blurb || company.sector}</em>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function HiringPanel({ companies, onOpen, onClose }: { companies: CompanySummary[]; onOpen: (slug: string) => void; onClose: () => void }) {
  const [sector, setSector] = useState("");
  const [area, setArea] = useState("");
  const hiring = useMemo(() => companies.filter((company) => company.hiring), [companies]);
  const sectors = useMemo(() => SECTORS.map(({ name }) => [name, hiring.filter((company) => company.sector === name).length] as const).filter(([, count]) => count > 0), [hiring]);
  const areas = useMemo(() => [...new Set(hiring.map((company) => company.area))].sort(), [hiring]);
  const shown = hiring.filter((company) => (!sector || company.sector === sector) && (!area || company.area === area));

  return (
    <>
      <button className="jobs-backdrop" onClick={onClose} aria-label="Close hiring list" />
      <section className="jobs-panel" aria-label="Startups that are hiring">
        <div className="jobs-heading">
          <div><p className="eyebrow">Work at a Chennai startup</p><h2>{formatCount(hiring.length)} startups hiring</h2></div>
          <button onClick={onClose} aria-label="Close hiring list">×</button>
        </div>
        <p className="jobs-note">Startups with a careers page or a recent hiring post. Roles change fast, so check the company&rsquo;s page for what&rsquo;s open today.</p>
        <div className="job-filters">
          <select value={sector} onChange={(event) => setSector(event.target.value)} aria-label="Sector">
            <option value="">All sectors</option>
            {sectors.map(([name, count]) => <option key={name} value={name}>{name} ({count})</option>)}
          </select>
          <select value={area} onChange={(event) => setArea(event.target.value)} aria-label="Neighbourhood">
            <option value="">All neighbourhoods</option>
            {areas.map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <div className="jobs-results"><b>{shown.length}</b> {shown.length === 1 ? "startup" : "startups"}</div>
        <div className="jobs-list">
          {shown.map((company) => (
            <article key={company.slug} className="job-card">
              <CompanyLogo name={company.name} logo={company.logo} />
              <div>
                <h3><button onClick={() => onOpen(company.slug)}>{company.name}</button></h3>
                <p>{company.blurb}</p>
                <span>{company.sector}</span><span>{company.area}</span>
              </div>
              <a href={company.careersUrl} target="_blank" rel="noopener noreferrer">Open roles <span aria-hidden="true">↗</span></a>
            </article>
          ))}
          {shown.length === 0 && <div className="jobs-empty">No startups match these filters.</div>}
        </div>
      </section>
    </>
  );
}

const detailCache = new Map<string, Promise<CompanyDetail>>();
function loadDetail(slug: string) {
  let pending = detailCache.get(slug);
  if (!pending) {
    pending = fetch(`/api/company/${slug}`).then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<CompanyDetail>;
    });
    pending.catch(() => detailCache.delete(slug));
    detailCache.set(slug, pending);
  }
  return pending;
}

function distanceKm(a: CompanySummary, b: CompanySummary) {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return Infinity;
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };

function CompanyView({ company, onOpen, related, onShowOnMap }: {
  company: CompanySummary;
  onOpen: (slug: string) => void;
  related: CompanySummary[];
  onShowOnMap?: () => void;
}) {
  const [detail, setDetail] = useState<CompanyDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let live = true;
    setDetail(null);
    setFailed(false);
    setCopied(false);
    setExpanded(false);
    loadDetail(company.slug).then((value) => live && setDetail(value)).catch(() => live && setFailed(true));
    return () => { live = false; };
  }, [company.slug]);

  const nearby = useMemo(() => related
    .filter((other) => other.slug !== company.slug)
    .map((other) => ({ other, km: distanceKm(company, other) }))
    .filter(({ km }) => km < 3)
    .sort((a, b) => a.km - b.km || b.other.rank - a.other.rank)
    .slice(0, 4), [company, related]);
  const similar = useMemo(() => {
    const near = new Set(nearby.map(({ other }) => other.slug));
    return related
      .filter((other) => other.slug !== company.slug && other.sector === company.sector && !near.has(other.slug))
      .sort((a, b) => b.rank - a.rank)
      .slice(0, 3);
  }, [company, nearby, related]);

  async function share() {
    const url = `${window.location.origin}/company/${company.slug}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) await navigator.share({ title: company.name, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    } catch { /* dismissed */ }
  }

  const description = detail?.description && detail.description !== detail.tagline ? detail.description : "";
  const stats = detail ? [
    ["Founded", detail.founded ? String(detail.founded) : ""],
    ["Team", detail.teamSize.replace(/\s*\(.*\)\s*$/, "")],
    ["Funding", detail.funding],
  ].filter(([, value]) => value) : [];
  const directions = company.lat != null ? `https://www.google.com/maps/search/?api=1&query=${company.lat},${company.lng}` : "";
  const badges = [
    company.hiring && "Hiring",
    company.scaleup && "Scaleup",
    company.funded && !company.scaleup && "Funded",
    company.incubator && `${company.incubator} incubated`,
  ].filter(Boolean) as string[];

  return (
    <div className="company-view">
      <header className="cv-head">
        <CompanyLogo name={company.name} logo={company.logo} />
        <div>
          <h2>{company.name}</h2>
          <p className="cv-meta">
            <span className="cv-sector" style={{ "--dot": sectorColor(company.sector) } as React.CSSProperties}>{company.sector}</span>
            <span>{company.area}</span>
          </p>
        </div>
      </header>

      {badges.length > 0 && <div className="cv-badges">{badges.map((badge) => <span key={badge} className={badge === "Hiring" ? "is-hiring" : ""}>{badge}</span>)}</div>}

      {detail?.tagline && <p className="cv-tagline">{detail.tagline}</p>}
      {!detail && company.blurb && <p className="cv-description">{company.blurb}</p>}
      {failed && <p className="panel-note">Couldn&rsquo;t load the full profile. <Link href={`/company/${company.slug}`}>Open the profile page</Link>.</p>}
      {!detail && !failed && <div className="skeleton" aria-label="Loading profile" />}

      {description && (
        <div className={`cv-description ${expanded || description.length < 260 ? "" : "is-clamped"}`}>
          <p>{description}</p>
          {description.length >= 260 && <button onClick={() => setExpanded(!expanded)}>{expanded ? "Show less" : "Read more"}</button>}
        </div>
      )}

      {stats.length > 0 && (
        <dl className="cv-stats">
          {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd title={value}>{value}</dd></div>)}
        </dl>
      )}
      {detail?.founders && <p className="cv-line"><span>Founders</span>{detail.founders}</p>}
      {detail?.hiringNote && <p className="panel-hiring"><b>Hiring</b> {detail.hiringNote}</p>}

      <div className="cv-actions">
        {detail?.website && (
          <a className="cv-primary" href={detail.website} target="_blank" rel="noopener noreferrer" onClick={() => track("outbound_website", { company: company.slug })}>
            <span>Visit website<em>{hostOf(detail.website)}</em></span><i aria-hidden="true">↗</i>
          </a>
        )}
        <div className="cv-secondary">
          {company.careersUrl && <a href={company.careersUrl} target="_blank" rel="noopener noreferrer" onClick={() => track("outbound_careers", { company: company.slug })}>Open roles</a>}
          {directions && <a href={directions} target="_blank" rel="noopener noreferrer">Directions</a>}
          {onShowOnMap && <button onClick={onShowOnMap}>Show on map</button>}
          <button onClick={share}>{copied ? "Link copied" : "Share"}</button>
        </div>
      </div>
      {detail && !detail.website && <p className="panel-note">No working website on record.</p>}
      {company.lat == null && <p className="panel-note">Exact location not on file yet.</p>}

      {nearby.length > 0 && (
        <section className="cv-section">
          <h3>Nearby</h3>
          <ul className="mini-list">
            {nearby.map(({ other, km }) => (
              <li key={other.slug}>
                <button onClick={() => onOpen(other.slug)}>
                  <CompanyLogo name={other.name} logo={other.logo} />
                  <span><b>{other.name}</b><em>{other.sector}</em></span>
                  <small>{km < 0.1 ? "same building" : `${km.toFixed(1)} km`}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {similar.length > 0 && (
        <section className="cv-section">
          <h3>More in {company.sector}</h3>
          <CompanyList companies={similar} onOpen={onOpen} />
        </section>
      )}

      {detail && (
        <p className="panel-sources">
          {detail.sources.length > 0 && <>Source: {detail.sources.slice(0, 2).map((source, i) => (
            <span key={source.url}>{i > 0 && ", "}<a href={source.url} target="_blank" rel="noopener noreferrer nofollow">{source.label}</a></span>
          ))}<br /></>}
          <Link href={`/submit?company=${company.slug}`}>Suggest an edit</Link>
          <span aria-hidden="true"> · </span>
          <Link href={`/company/${company.slug}`}>Full profile</Link>
        </p>
      )}
    </div>
  );
}

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="empty-state">
      <span aria-hidden="true">⌁</span>
      <h2>No startups match</h2>
      <p>Try a shorter search or clear the filters.</p>
      <button onClick={onClear}>Clear filters</button>
    </div>
  );
}
