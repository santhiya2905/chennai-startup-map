"use client";

import { useState } from "react";
import { initialOf } from "@/lib/shared";

export default function CompanyLogo({ name, logo }: { name: string; logo: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="company-logo" aria-hidden="true">
      {logo && !failed ? <img src={logo} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <b>{initialOf(name)}</b>}
    </span>
  );
}
