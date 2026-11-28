import type { Metadata } from "next";
import SubmitForm, { type SubmitKind } from "@/components/submit-form";
import ads from "@/data/ads.json";
import { getCompany } from "@/lib/companies";
import { redirect } from "next/navigation";
import { SECTORS } from "@/lib/shared";

export const metadata: Metadata = {
  title: "Add a startup, suggest an edit or promote yours",
  description: "Add a Chennai startup to the map, correct a listing, or book a sponsored slot.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function SubmitPage({ searchParams }: Props) {
  const params = await searchParams;
  const slug = typeof params.company === "string" ? params.company : "";
  const company = slug ? getCompany(slug) : null;
  if (params.type === "ad") redirect(typeof params.slot === "string" ? `/advertise?slot=${encodeURIComponent(params.slot)}` : "/advertise");
  const kind: SubmitKind = company ? "edit" : "new";
  const slot = typeof params.slot === "string" ? ads.slots.find((item) => item.id === params.slot) : undefined;

  return (
    <SubmitForm
      kind={kind}
      company={company ? { slug: company.slug, name: company.name, website: company.website } : null}
      sectors={SECTORS.map(({ name }) => name)}
      slots={ads.slots.map((item, index) => ({ id: item.id, label: `Slot ${index + 1} · ${ads.price}${item.sponsor ? " (taken)" : ""}` }))}
      initialSlot={slot?.id ?? ""}
    />
  );
}
