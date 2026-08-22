import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CityDirectory } from "@/app/components/CityDirectory";
import { SiteFooter, SiteHeader } from "@/app/components/SiteChrome";
import { getPublishedCity } from "@/lib/demeter/catalog";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { directoryPage, normalizeDirectoryQuery } from "@/lib/demeter/discovery";
import { neighborhoodCatalog } from "@/lib/demeter/neighborhood";
import { absoluteSiteUrl } from "@/lib/demeter/site";

export const revalidate = 3600;

export function generateStaticParams() {
  return [{ citySlug: "nashville" }];
}

export async function generateMetadata({ params, searchParams }: { params: Promise<{ citySlug: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const { citySlug } = await params;
  const queryInput = await searchParams;
  const city = getPublishedCity(citySlug);
  if (!city) notFound();
  const isFiltered = Object.keys(queryInput ?? {}).some((key) => key !== "page");
  if (isFiltered) {
    return { title: `${city.name} restaurant directory`, robots: { index: false, follow: true }, alternates: { canonical: `/city/${city.slug}` } };
  }
  return {
    title: `${city.name} restaurant directory`,
    description: `Explore restaurants in ${city.name} by name, cuisine, neighborhood, and address, with a clear Demeter Score for local-vs-visitor fit.`,
    alternates: { canonical: `/city/${city.slug}` },
  };
}

export default async function CityPage({ params, searchParams }: { params: Promise<{ citySlug: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const { citySlug } = await params;
  const snapshot = await getPublicCitySnapshot(citySlug);
  if (!snapshot) notFound();
  const queryInput = await searchParams;
  const normalizedParams = new URLSearchParams();
  for (const [key, value] of Object.entries(queryInput ?? {})) {
    if (typeof value === "string" && value) normalizedParams.set(key, value);
  }
  const pageData = directoryPage(snapshot.restaurants, normalizeDirectoryQuery(normalizedParams));
  const isFiltered = Object.keys(queryInput ?? {}).some((key) => key !== "page");
  const neighborhoods = neighborhoodCatalog(snapshot.restaurants);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${snapshot.city.name} restaurant directory`,
    numberOfItems: pageData.pagination.totalItems,
    itemListElement: pageData.items.map((place, index) => ({ "@type": "ListItem", position: (pageData.pagination.page - 1) * 24 + index + 1, url: absoluteSiteUrl(`/city/${snapshot.city.slug}/${place.slug}`), name: place.name })),
  };
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} data-noindex={isFiltered ? "true" : undefined}>
        <section className="city-hero sun-page-hero compact-city-hero">
        <div className="page-sun" aria-hidden="true" />
        <p className="eyebrow">Restaurant directory</p>
        <h1>Explore <em>{snapshot.city.name}.</em></h1>
        <div className="city-hero-meta">
        <p>{snapshot.restaurants.length.toLocaleString("en-US")} restaurants to browse by cuisine, neighborhood, address, and audience fit. Compare each score with evidence strength and available listing details.</p>
          <Link href={`/city/${snapshot.city.slug}/map`}>Open the map</Link>
        </div>
        </section>
        <CityDirectory citySlug={snapshot.city.slug} restaurants={pageData.items} facets={pageData.facets} query={pageData.query} pagination={pageData.pagination} />
        <section className="city-seo-note" aria-labelledby="neighborhood-title">
          <p className="eyebrow">Neighborhoods</p>
          <h2 id="neighborhood-title">Browse by area.</h2>
          <ul>{neighborhoods.map((entry) => <li key={entry.slug}><Link href={`/city/${snapshot.city.slug}/neighborhood/${entry.slug}`}>{entry.name} · {entry.count}</Link></li>)}</ul>
        </section>
        <section className="city-seo-note">
        <p className="eyebrow">About the score</p>
        <h2>One rubric. Every restaurant.</h2>
        <p>A higher Demeter Score means the available details point more strongly toward repeat, everyday local use. The number comes from a fixed six-clue rubric, so it is consistent across the directory. It is an estimate of local-vs-visitor fit, not a rating of food quality or a guarantee of value.</p>
        </section>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
