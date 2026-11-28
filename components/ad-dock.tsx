"use client";

import { track } from "@vercel/analytics";
import { useEffect, useState } from "react";

export type AdSlot = {
  id: string;
  sponsor: { name: string; logo: string; url: string; until?: string } | null;
};

const DISMISS_KEY = "csm-ad-dock-dismissed";

export default function AdDock({ slots, contact, price, listPrice, offerLabel }: { slots: AdSlot[]; contact: string; price: string; listPrice?: string; offerLabel?: string }) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => setHidden(sessionStorage.getItem(DISMISS_KEY) === "1"), []);
  if (hidden || slots.length === 0) return null;

  return (
    <aside className="ad-dock" aria-label="Sponsored">
      {slots.map((slot) => {
        const sponsor = slot.sponsor && (!slot.sponsor.until || new Date(slot.sponsor.until) > new Date()) ? slot.sponsor : null;
        return sponsor ? (
          <a key={slot.id} className="ad-slot ad-slot-sold" href={sponsor.url} target="_blank" rel="sponsored noopener" title={sponsor.name} onClick={() => track("sponsor_click", { slot: slot.id, sponsor: sponsor.name })}>
            <i>Ad</i>
            {sponsor.logo ? <img src={sponsor.logo} alt={sponsor.name} /> : <span>{sponsor.name}</span>}
          </a>
        ) : (
          <a key={slot.id} className="ad-slot ad-slot-open" href={`${contact}?slot=${slot.id}`} onClick={() => track("ad_slot_enquiry", { slot: slot.id })}>
            <span>Your logo here</span>
            <b>{offerLabel && listPrice && <s>{listPrice.replace(/\s*\/.*$/, "")}</s>}{price.replace(/\s*\/\s*month$/, "/mo")}</b>
          </a>
        );
      })}
      <button
        className="ad-dock-close"
        aria-label="Hide sponsored slots"
        onClick={() => { sessionStorage.setItem(DISMISS_KEY, "1"); setHidden(true); }}
      >×</button>
    </aside>
  );
}
