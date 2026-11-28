"use client";

import { track } from "@vercel/analytics";
import { FormEvent, useState } from "react";

export default function SubscribeForm({ source, compact = false }: { source: string; compact?: boolean }) {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form).entries()), source }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "That didn't go through. Try again in a minute.");
      track("digest_signup", { source });
      setStatus("done");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "That didn't go through. Try again in a minute.");
      setStatus("error");
    }
  }

  if (status === "done") return <p className={`subscribe-done ${compact ? "is-compact" : ""}`}>You&rsquo;re in. Look out for the next digest.</p>;

  return (
    <form className={`subscribe ${compact ? "is-compact" : ""}`} onSubmit={submit}>
      {!compact && (
        <div>
          <b>The Chennai startup digest</b>
          <p>Funding, launches and who&rsquo;s hiring, once a week. One email, no spam.</p>
        </div>
      )}
      <label className="honeypot" aria-hidden="true">Company URL<input name="company_url" tabIndex={-1} autoComplete="off" /></label>
      <div className="subscribe-row">
        <input name="email" type="email" required placeholder="you@email.com" aria-label="Email address" />
        <button type="submit" disabled={status === "sending"}>{status === "sending" ? "Joining…" : "Get the digest"}</button>
      </div>
      {status === "error" && <p className="subscribe-error" role="alert">{message}</p>}
    </form>
  );
}
