import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { INBOX } from "@/lib/site";

export const runtime = "nodejs";

const MAX_LENGTHS = {
  name: 120, website: 300, tagline: 200, description: 1200, stage: 40, sector: 60, address: 300,
  email: 180, jobs_url: 300, slot: 40, company_slug: 80,
} as const;

const KINDS = {
  new: { subject: "New startup", required: ["name", "website", "tagline", "email"], message: "Company name, website, one-line description and your email are required." },
  edit: { subject: "Edit suggestion", required: ["name", "description", "email"], message: "Describe the change and add your email." },
  ad: { subject: "Ad slot request", required: ["name", "website", "email"], message: "Add the company name, website and your email." },
} as const;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Please provide valid company details." }, { status: 400 });
    }
    if (typeof body.company_url === "string" && body.company_url.trim()) return NextResponse.json({ ok: true });

    const submission = Object.fromEntries(Object.entries(MAX_LENGTHS).map(([key, maximum]) => {
      const value = typeof body[key] === "string" ? body[key].trim().slice(0, maximum) : "";
      return [key, value];
    }));

    const kind = KINDS[body.kind as keyof typeof KINDS] ? (body.kind as keyof typeof KINDS) : "new";
    const rules = KINDS[kind];
    if (rules.required.some((field) => !submission[field])) {
      return NextResponse.json({ error: rules.message }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (submission.website) {
      try {
        const website = new URL(submission.website);
        if (!["http:", "https:"].includes(website.protocol)) throw new Error("Invalid website protocol");
      } catch {
        return NextResponse.json({ error: "Enter the website as a full address starting with https://." }, { status: 400 });
      }
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.SUBMISSION_EMAIL_FROM;
    if (!apiKey || !from) {
      console.error("Submission email is not configured: RESEND_API_KEY and SUBMISSION_EMAIL_FROM are required.");
      return NextResponse.json({ error: "Submissions are temporarily unavailable. Please try again later." }, { status: 503 });
    }

    const record = { id: randomUUID(), submittedAt: new Date().toISOString(), ...submission };
    const labels: Record<string, string> = {
      slot: "Ad slot", name: "Company name", company_slug: "Listing", website: "Website", tagline: "One-line description",
      sector: "Sector", stage: "Stage", address: "Address / neighbourhood", description: kind === "edit" ? "Requested change" : "Details",
      jobs_url: "Careers page", email: "Submitter email",
    };
    const text = [
      `${rules.subject} — Chennai Startup Map`,
      ...Object.entries(labels)
        .filter(([key]) => submission[key])
        .map(([key, label]) => key === "company_slug" ? `${label}: /company/${submission[key]}` : `${label}: ${submission[key]}`),
      `Submitted at: ${record.submittedAt}`,
      `Submission ID: ${record.id}`,
    ].join("\n\n");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [INBOX],
        reply_to: submission.email,
        subject: `${rules.subject}: ${submission.name.replace(/[\r\n]/g, " ")}`,
        text,
      }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || typeof result?.id !== "string" || !result.id) {
      console.error("Submission email rejected by provider", { status: response.status });
      return NextResponse.json({ error: "The submission could not be emailed. Please try again." }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Please provide valid company details." }, { status: 400 });
    }
    console.error("Submission email request failed", { error: error instanceof Error ? error.name : "UnknownError" });
    return NextResponse.json({ error: "The submission could not be emailed. Please try again." }, { status: 500 });
  }
}
