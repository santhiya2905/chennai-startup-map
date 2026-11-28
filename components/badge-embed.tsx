"use client";

import { useState } from "react";

export default function BadgeEmbed({ profileUrl, badgeUrl, name }: { profileUrl: string; badgeUrl: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const snippet = `<a href="${profileUrl}" target="_blank" rel="noopener"><img src="${badgeUrl}" alt="${name.replace(/"/g, "&quot;")} on Chennai Startup Map" width="220" height="44"></a>`;
  return (
    <div className="badge-embed">
      <img src="/badge.svg" alt="Listed on Chennai Startup Map badge" width={220} height={44} />
      <p>Founders: add this badge to your website footer so visitors (and candidates) can find your profile.</p>
      <pre><code>{snippet}</code></pre>
      <button onClick={async () => { await navigator.clipboard.writeText(snippet); setCopied(true); setTimeout(() => setCopied(false), 1800); }}>
        {copied ? "Copied" : "Copy HTML"}
      </button>
    </div>
  );
}
