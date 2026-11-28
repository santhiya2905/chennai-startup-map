"use client";

import { track } from "@vercel/analytics";
import { FormEvent, useState } from "react";

type Slot = { id: string; label: string; taken: boolean; takenBy: string };
type Status = "idle" | "submitting" | "done" | "error";

export default function AdvertiseForm({ slots, initialSlot, price, listPrice, offerLabel, openCount }: { slots: Slot[]; initialSlot: string; price: string; listPrice: string; offerLabel: string; openCount: number }) {
  const [slot, setSlot] = useState(initialSlot);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("submitting");
    setMessage("");
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form).entries()), slot, kind: "ad" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The request didn't go through. Check your connection and try again.");
      track("ad_slot_requested", { slot });
      setStatus("done");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The request didn't go through. Check your connection and try again.");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="ad-card ad-done">
        <span aria-hidden="true">✓</span>
        <h2>Request sent</h2>
        <p>We&rsquo;ll email you within a day with payment details for {slots.find((item) => item.id === slot)?.label ?? "your slot"}. Your logo goes live once it&rsquo;s paid.</p>
      </div>
    );
  }

  return (
    <div className="ad-card">
      <div className="ad-card-head">
        <h2>Book a slot</h2>
        <p>{listPrice && <s>{listPrice}</s>}<b>{price}</b> · {openCount} of {slots.length} open</p>
      </div>

      {offerLabel && <p className="ad-offer"><b>{offerLabel}</b> Lock in ₹500 a month while early slots last. The price goes to {listPrice} later; booked slots keep their rate while you renew.</p>}
      <div className="ad-preview" aria-label="Preview of the slot bar on the map">
        <span className="ad-preview-map" aria-hidden="true" />
        <div className="ad-preview-dock">
          {slots.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={item.taken}
              className={`${item.id === slot ? "is-mine" : ""} ${item.taken ? "is-taken" : ""}`}
              onClick={() => setSlot(item.id)}
              aria-pressed={item.id === slot}
              title={item.taken ? `Taken by ${item.takenBy}` : `Choose ${item.label}`}
            >
              {item.id === slot ? (name.trim() || "Your logo") : item.taken ? item.takenBy || "Taken" : item.label}
            </button>
          ))}
        </div>
        <p>{slot ? "Tap a slot to switch. This is how the bar looks on the map." : "All slots are taken. Join the waitlist below."}</p>
      </div>

      <form className="ad-form" onSubmit={submit}>
        <label className="honeypot" aria-hidden="true">Company URL<input name="company_url" tabIndex={-1} autoComplete="off" /></label>
        <label>
          <span>Company name</span>
          <input name="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Acme Robotics" />
        </label>
        <label>
          <span>Website the logo links to</span>
          <input name="website" type="url" required placeholder="https://" maxLength={300} />
        </label>
        <label>
          <span>Your email</span>
          <input name="email" type="email" required placeholder="you@company.com" />
        </label>
        <label>
          <span>Notes <em>optional</em></span>
          <textarea name="description" rows={2} maxLength={1200} placeholder="Start date, what you're promoting" />
        </label>
        {status === "error" && <p className="ad-error" role="alert">{message}</p>}
        <button type="submit" disabled={status === "submitting"}>
          {status === "submitting" ? "Sending…" : slot ? `Request ${slots.find((item) => item.id === slot)?.label} · ${price}` : "Join the waitlist"}
        </button>
        <p className="ad-fine">No payment now. We email UPI or bank details and an invoice.</p>
      </form>
    </div>
  );
}
