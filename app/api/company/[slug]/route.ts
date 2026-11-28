import { NextResponse } from "next/server";
import { allCompanies, getCompany } from "@/lib/companies";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return allCompanies().map((company) => ({ slug: company.slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const company = getCompany((await params).slug);
  if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });
  return NextResponse.json(company);
}
