import type { Metadata } from "next";
import Link from "next/link";
import { CorrectionForm } from "@/app/components/CorrectionForm";
import { SiteFooter, SiteHeader } from "@/app/components/SiteChrome";
import { safeInternalPath } from "@/lib/demeter/site";

export const metadata: Metadata = {
  title: "Report a listing issue",
  description: "Tell Demeter about a restaurant detail that needs correcting.",
  alternates: { canonical: "/report" },
};

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ restaurant?: string; city?: string; returnTo?: string }> }) {
  const params = await searchParams;
  const returnTo = safeInternalPath(params.returnTo);
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="page-hero report-hero sun-page-hero">
          <div className="page-sun" aria-hidden="true" />
          <p className="eyebrow">Help keep it accurate</p>
          <h1>Spot something wrong?</h1>
          <p>Send a correction for an address, price, website, or other public listing detail. We will review it for a future update.</p>
          <Link className="text-link" href={returnTo}>Go back to the listing</Link>
        </section>
        <section className="report-body section-pad" aria-labelledby="report-form-title">
          <div><p className="eyebrow">Listing correction</p><h2 id="report-form-title">Tell us what changed.</h2><p>There is no account to create. The form opens your email app so you can review the message before sending it.</p></div>
          <CorrectionForm restaurant={params.restaurant} city={params.city} returnTo={returnTo} />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
