"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export type SubmitKind = "new" | "edit" | "ad";
type Status = "idle" | "submitting" | "done" | "error";

const COPY: Record<SubmitKind, { title: string; intro: string; button: string; done: string; doneNote: string }> = {
  new: {
    title: "Add a startup",
    intro: "Know a Chennai startup that should be on the map? Name, website, a one-line description and your email are required. We check every listing before it goes live.",
    button: "Send for review",
    done: "Sent for review.",
    doneNote: "We check each startup by hand before adding it to the map.",
  },
  edit: {
    title: "Suggest an edit",
    intro: "Tell us what's wrong or missing. Founders: use your company email so we can verify the change faster.",
    button: "Send edit",
    done: "Edit sent.",
    doneNote: "We'll review it and update the listing.",
  },
  ad: {
    title: "Promote your startup",
    intro: "Put your logo on the map in front of founders, engineers looking for work and investors exploring Chennai's startups. Each slot is ₹500 a month. Pick one and we'll reply with payment details.",
    button: "Request this slot",
    done: "Request sent.",
    doneNote: "We'll reply by email with available dates and payment details.",
  },
};

const STAGES = ["Bootstrapped", "Pre-seed", "Seed", "Series A", "Series B", "Series C+", "Public", "Acquired"];

type Props = {
  kind: SubmitKind;
  company: { slug: string; name: string; website: string } | null;
  sectors: string[];
  slots: { id: string; label: string }[];
  initialSlot: string;
};

export default function SubmitForm({ kind, company, sectors, slots, initialSlot }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const copy = COPY[kind];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("submitting");
    setMessage("");
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form).entries()), kind, company_slug: company?.slug ?? "" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "The request didn't go through. Check your connection and try again.");
      form.reset();
      setStatus("done");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The request didn't go through. Check your connection and try again.");
      setStatus("error");
    }
  }

  return (
    <main className="submit-page">
      <section className="submit-card">
        <Link className="submit-back" href={company ? `/?c=${company.slug}` : "/"}>← Back to the map</Link>
        <div className="submit-brand"><span className="brand-mark" aria-hidden="true">C</span><b>Chennai Startup Map</b></div>

        {status === "done" ? (
          <div className="submit-success">
            <span aria-hidden="true">✓</span>
            <h1>{copy.done}</h1>
            <p>{copy.doneNote}</p>
            <button onClick={() => setStatus("idle")}>Send another</button>
          </div>
        ) : (
          <>
            {kind !== "edit" && (
              <nav className="submit-tabs" aria-label="What do you want to do?">
                <Link href="/submit" aria-current={kind === "new" ? "page" : undefined}>Add a startup</Link>
                <Link href="/advertise">Promote your startup</Link>
              </nav>
            )}
            <h1 style={{ marginTop: kind === "edit" ? 0 : 26 }}>{company && kind === "edit" ? `Suggest an edit to ${company.name}` : copy.title}</h1>
            <p className="submit-intro">{copy.intro}</p>

            <form className="submit-form" onSubmit={submit}>
              <label className="honeypot" aria-hidden="true">Company URL<input name="company_url" tabIndex={-1} autoComplete="off" /></label>

              {kind === "ad" && (
                <Field label="Slot" required>
                  <select name="slot" defaultValue={initialSlot} required>
                    <option value="" disabled>Choose a slot…</option>
                    {slots.map((slot) => <option key={slot.id} value={slot.id}>{slot.label}</option>)}
                  </select>
                </Field>
              )}

              <Field label="Company name" required>
                <input name="name" required maxLength={120} defaultValue={company?.name} readOnly={kind === "edit"} />
              </Field>
              <Field label="Website" required={kind !== "edit"}>
                <input name="website" type="url" required={kind !== "edit"} placeholder="https://…" defaultValue={company?.website} />
              </Field>

              {kind === "edit" ? (
                <Field label="What should change?" hint="New address, description, funding, founders, hiring page, or a closure" required>
                  <textarea name="description" rows={5} maxLength={1200} required />
                </Field>
              ) : kind === "ad" ? (
                <Field label="Anything we should know?" hint="Preferred dates, what you're promoting">
                  <textarea name="description" rows={3} maxLength={1200} />
                </Field>
              ) : (
                <>
                  <Field label="One-line description" hint="What they make, in a sentence" required>
                    <input name="tagline" required maxLength={200} />
                  </Field>
                  <div className="submit-form-grid">
                    <Field label="Sector">
                      <select name="sector" defaultValue="">
                        <option value="">Choose a sector…</option>
                        {sectors.map((sector) => <option key={sector}>{sector}</option>)}
                      </select>
                    </Field>
                    <Field label="Stage">
                      <select name="stage" defaultValue="">
                        <option value="">Choose a stage…</option>
                        {STAGES.map((stage) => <option key={stage}>{stage}</option>)}
                      </select>
                    </Field>
                  </div>
                  <Field label="Office address or neighbourhood" hint="So we can pin it on the map">
                    <input name="address" maxLength={300} placeholder="e.g. IIT Madras Research Park, Taramani" />
                  </Field>
                  <Field label="More details" hint="Founders, year founded, funding">
                    <textarea name="description" rows={4} maxLength={1200} />
                  </Field>
                  <Field label="Careers page" hint="If you're hiring">
                    <input name="jobs_url" type="url" placeholder="https://yourcompany.com/careers" maxLength={300} />
                  </Field>
                </>
              )}

              <Field label="Your email" hint="We'll only use it to reply" required>
                <input name="email" type="email" required placeholder="you@company.com" />
              </Field>

              {status === "error" && <p className="submit-error" role="alert">{message}</p>}
              <button className="submit-form-button" type="submit" disabled={status === "submitting"}>
                {status === "submitting" ? "Sending…" : copy.button}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="form-field">
      <span>{label}{required && <b> *</b>}{hint && <em> — {hint}</em>}</span>
      {children}
    </label>
  );
}
