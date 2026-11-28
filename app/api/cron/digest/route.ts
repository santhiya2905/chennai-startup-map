import { NextResponse } from "next/server";
import { allCompanies } from "@/lib/companies";
import { getNews } from "@/lib/news";
import { SITE_URL } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/**
 * Weekly digest, triggered by the Vercel cron in vercel.json (Mondays 03:30 UTC = 9:00 IST).
 * Sends only when DIGEST_ENABLED=1, RESEND_AUDIENCE_ID, RESEND_API_KEY, SUBMISSION_EMAIL_FROM and CRON_SECRET are all set.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { DIGEST_ENABLED, RESEND_AUDIENCE_ID: audience, RESEND_API_KEY: apiKey, SUBMISSION_EMAIL_FROM: from } = process.env;
  if (DIGEST_ENABLED !== "1" || !audience || !apiKey || !from) return NextResponse.json({ skipped: "digest is not enabled" });

  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const news = (await getNews(40)).filter((item) => new Date(item.publishedAt).getTime() > weekAgo).slice(0, 8);
  const hiring = allCompanies().filter((company) => company.hiring);
  const week = Math.floor(Date.now() / (7 * 24 * 3600 * 1000));
  const picks = Array.from({ length: Math.min(6, hiring.length) }, (_, i) => hiring[(week * 6 + i) % hiring.length]);
  const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  const link = (href: string, text: string) => `<a href="${escape(href)}" style="color:#7c3aed;text-decoration:none">${escape(text)}</a>`;
  const html = `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:auto;color:#1d1426;line-height:1.5">
  <p style="color:#6b5d78;font-size:12px;margin:0 0 4px">Chennai Startup Map · ${escape(date)}</p>
  <h1 style="font-size:22px;margin:0 0 18px">This week in Chennai startups</h1>
  ${news.length ? `<h2 style="font-size:15px;margin:18px 0 8px">News</h2><ul style="padding-left:18px;margin:0">${news.map((item) => `<li style="margin:0 0 8px">${link(item.url, item.title)} <span style="color:#6b5d78;font-size:12px">· ${escape(item.source)}${item.tag ? ` · ${escape(item.tag)}` : ""}</span></li>`).join("")}</ul>` : ""}
  <h2 style="font-size:15px;margin:22px 0 8px">Startups hiring</h2>
  <ul style="padding-left:18px;margin:0">${picks.map((company) => `<li style="margin:0 0 8px">${link(`${SITE_URL}/company/${company.slug}`, company.name)} <span style="color:#6b5d78;font-size:12px">· ${escape(company.sector)} · ${escape(company.area)}</span>${company.tagline ? `<br><span style="font-size:13px">${escape(company.tagline)}</span>` : ""}</li>`).join("")}</ul>
  <p style="margin:22px 0 0">${link(`${SITE_URL}/hiring`, `See all ${hiring.length} startups hiring →`)}</p>
  <p style="margin:26px 0 0;font-size:12px;color:#6b5d78">You're getting this because you signed up at ${link(SITE_URL, "startupschennai.com")}. ${link("{{{RESEND_UNSUBSCRIBE_URL}}}", "Unsubscribe")}.</p>
</div>`;

  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
  const created = await fetch("https://api.resend.com/broadcasts", {
    method: "POST", headers,
    body: JSON.stringify({ audience_id: audience, from, subject: `This week in Chennai startups · ${date}`, html, name: `Digest ${date}` }),
  });
  const broadcast = await created.json().catch(() => null);
  if (!created.ok || !broadcast?.id) return NextResponse.json({ error: "Could not create broadcast", status: created.status }, { status: 502 });
  const sent = await fetch(`https://api.resend.com/broadcasts/${broadcast.id}/send`, { method: "POST", headers, body: "{}" });
  if (!sent.ok) return NextResponse.json({ error: "Could not send broadcast", status: sent.status }, { status: 502 });
  return NextResponse.json({ ok: true, news: news.length, hiring: picks.length });
}
