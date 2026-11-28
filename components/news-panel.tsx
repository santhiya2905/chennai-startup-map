"use client";

import { useEffect, useState } from "react";
import type { NewsItem } from "@/lib/news";

const PAGE = 5;
const POLL_MS = 10 * 60 * 1000;
const COLLAPSE_KEY = "csm-news-collapsed";

function ago(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days}d ago` : new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function NewsPanel({ onOpenCompany }: { onOpenCompany: (slug: string) => void }) {
  const [items, setItems] = useState<NewsItem[] | null>(null);
  const [page, setPage] = useState(0);
  const [collapsed, setCollapsed] = useState(true);

  useEffect(() => {
    setCollapsed(window.matchMedia("(max-width: 900px)").matches || localStorage.getItem(COLLAPSE_KEY) === "1");
    let live = true;
    const load = () => fetch("/api/news").then((response) => response.json()).then((data) => live && setItems(data.items ?? [])).catch(() => live && setItems((current) => current ?? []));
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => { live = false; window.clearInterval(timer); };
  }, []);

  const toggle = (next: boolean) => {
    setCollapsed(next);
    localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
  };

  if (items && items.length === 0) return null;
  const pages = Math.max(1, Math.ceil((items?.length ?? 0) / PAGE));
  const shown = (items ?? []).slice(page * PAGE, page * PAGE + PAGE);

  if (collapsed) {
    return (
      <button className="news-pill" onClick={() => toggle(false)} aria-expanded="false">
        <span className="news-live" aria-hidden="true" />Chennai startup news{items && <b>{items.length}</b>}
      </button>
    );
  }

  return (
    <aside className="news-panel" aria-label="Latest Chennai startup news">
      <header>
        <h2><span className="news-live" aria-hidden="true" />Latest news</h2>
        <button onClick={() => toggle(true)} aria-label="Minimise news">–</button>
      </header>
      {!items ? (
        <div className="news-loading">{Array.from({ length: 4 }, (_, i) => <span key={i} />)}</div>
      ) : (
        <ol>
          {shown.map((item) => (
            <li key={item.id}>
              <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a>
              <p>
                <span>{item.source}</span>
                <span>{ago(item.publishedAt)}</span>
                {item.tag && <em data-tag={item.tag}>{item.tag}</em>}
              </p>
              {item.companies.length > 0 && (
                <div className="news-companies">
                  {item.companies.map((company) => (
                    <button key={company.slug} onClick={() => onOpenCompany(company.slug)}>On the map: {company.name}</button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {items && (
        <footer>
          <span>{page * PAGE + 1}–{Math.min(items.length, page * PAGE + PAGE)} of {items.length}</span>
          <a href="/news#subscribe">Get it weekly</a>
          <a href="/news">All news</a>
          <button onClick={() => setPage((page + 1) % pages)}>{page + 1 < pages ? "Next" : "First"}</button>
        </footer>
      )}
    </aside>
  );
}
