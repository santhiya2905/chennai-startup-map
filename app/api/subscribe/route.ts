import { NextResponse } from "next/server";
import { INBOX } from "@/lib/site";

export const runtime = "nodejs";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Weekly-digest signup. Adds the address to a Resend Audience when RESEND_AUDIENCE_ID is set;
 * otherwise emails it to the inbox so no signup is lost before the audience exists.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your email address." }, { status: 400 }); }
  if (typeof body.company_url === "string" && body.company_url.trim()) return NextResponse.json({ ok: true });
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 180) : "";
  const source = typeof body.source === "string" ? body.source.slice(0, 40) : "site";
  if (!EMAIL.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Signups are paused right now. Try again later." }, { status: 503 });
  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };

  try {
    const audience = process.env.RESEND_AUDIENCE_ID;
    if (audience) {
      const response = await fetch(`https://api.resend.com/audiences/${audience}/contacts`, {
        method: "POST", headers, body: JSON.stringify({ email, unsubscribed: false }), signal: AbortSignal.timeout(10000),
      });
      if (response.ok || response.status === 409) return NextResponse.json({ ok: true });
      console.error("Resend audience rejected signup", { status: response.status });
    }
    const from = process.env.SUBMISSION_EMAIL_FROM;
    if (!from) return NextResponse.json({ error: "Signups are paused right now. Try again later." }, { status: 503 });
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", headers, signal: AbortSignal.timeout(10000),
      body: JSON.stringify({ from, to: [INBOX], subject: "New digest subscriber — Chennai Startup Map", text: `Email: ${email}\nSignup from: ${source}\nAt: ${new Date().toISOString()}` }),
    });
    if (!response.ok) throw new Error(String(response.status));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Subscribe failed", { error: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "That didn't go through. Try again in a minute." }, { status: 502 });
  }
}
