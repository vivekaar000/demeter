import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/SiteChrome";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { parseShortlistSlugs } from "@/lib/demeter/shortlist";
import { demeterScoreBandLabel, publicFreshnessLabel, publicWebsiteUrl } from "@/lib/demeter/public-view";

export const metadata: Metadata = { title: "Compare restaurants", robots: { index: false, follow: true } };

export default async function ComparePage({ params, searchParams }: { params: Promise<{ citySlug: string }>; searchParams?: Promise<{ places?: string }> }) {
  const { citySlug } = await params;
  const query = await searchParams ?? {};
  const snapshot = await getPublicCitySnapshot(citySlug);
  if (!snapshot) notFoundSafe();
  const bySlug = new Map(snapshot.restaurants.map((place) => [place.slug, place]));
  const slugs = parseShortlistSlugs(query.places ?? null, bySlug);
  if (!slugs) return compareError();
  const rows = slugs.map((slug) => bySlug.get(slug)!);
  type ComparePlace = { id: string; slug: string; name: string; neighborhood: string; cuisine: string; priceLevel: number | null; website: string | null; localFactor: number; scoreConfidence: number; lastAnalyzedAt: number };

  const fields: Array<[string, (place: ComparePlace) => string]> = [
    ["Demeter Score", (place: ComparePlace) => `${Math.round(place.localFactor)} · ${demeterScoreBandLabel(place.localFactor >= 70 ? "local" : place.localFactor >= 40 ? "mixed" : "visitor")}`],
    ["Evidence", (place: ComparePlace) => place.scoreConfidence >= 75 ? "High evidence" : place.scoreConfidence >= 50 ? "Moderate evidence" : "Limited evidence"],
    ["Neighborhood", (place: ComparePlace) => place.neighborhood || "Not listed"],
    ["Cuisine", (place: ComparePlace) => place.cuisine || "Restaurant"],
    ["Price", (place: ComparePlace) => place.priceLevel == null ? "Not listed" : "$".repeat(Math.max(1, Math.min(4, place.priceLevel)))],
    ["Website", (place: ComparePlace) => publicWebsiteUrl(place.website) ? "Available" : "Not available"],
    ["Last checked", (place: ComparePlace) => publicFreshnessLabel(place.lastAnalyzedAt)],
  ];
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="page-hero compact-city-hero sun-page-hero"><div className="page-sun" aria-hidden="true" /><p className="eyebrow">Comparison</p><h1>Compare side by side.</h1><p>This comparison shows facts. It does not declare a winner.</p></section>
        <section aria-labelledby="comparison-title">
          <h2 id="comparison-title" className="sr-only">Restaurant comparison</h2>
          <div className="comparison-scroll" tabIndex={0} aria-label="Scrollable comparison table">
            <table className="comparison-table">
              <caption className="sr-only">Restaurants compared across score, evidence, and practical listing details</caption>
              <thead><tr><th scope="col">Detail</th>{rows.map((place) => <th key={place.id} scope="col"><Link href={`/city/${citySlug}/${place.slug}`}>{place.name}</Link></th>)}</tr></thead>
              <tbody>{fields.map(([label, value]) => <tr key={label}><th scope="row">{label}</th>{rows.map((place) => <td key={place.id}>{value(place)}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}

function notFoundSafe(): never {
  throw new Error("City not found");
}

function compareError() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section><h1>Comparison unavailable</h1><p>Add two to four unique valid restaurants using the shortlist buttons.</p><Link href="/city/nashville">Open directory</Link></section>
      </main>
    </>
  );
}
