import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CityDirectory } from "@/app/components/CityDirectory";
import { SiteHeader } from "@/app/components/SiteChrome";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { directoryPage, normalizeDirectoryQuery } from "@/lib/demeter/discovery";
import { findNeighborhood } from "@/lib/demeter/neighborhood";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ citySlug: string; neighborhoodSlug: string }> }): Promise<Metadata> {
  const { citySlug, neighborhoodSlug } = await params;
  const snapshot = await getPublicCitySnapshot(citySlug);
  if (!snapshot) notFound();
  const neighborhood = findNeighborhood(snapshot.restaurants, neighborhoodSlug);
  if (!neighborhood) notFound();
  return {
    title: `${neighborhood.name} restaurants in ${snapshot.city.name}`,
    description: `${neighborhood.count} restaurants in ${neighborhood.name}, with Demeter Score bands and evidence strength.`,
    alternates: { canonical: `/city/${citySlug}/neighborhood/${neighborhood.slug}` },
  };
}

export default async function NeighborhoodPage({ params }: { params: Promise<{ citySlug: string; neighborhoodSlug: string }> }) {
  const { citySlug, neighborhoodSlug } = await params;
  const snapshot = await getPublicCitySnapshot(citySlug);
  if (!snapshot) notFound();
  const neighborhood = findNeighborhood(snapshot.restaurants, neighborhoodSlug);
  if (!neighborhood) notFound();
  const filteredRestaurants = snapshot.restaurants.filter((place) => place.neighborhood === neighborhood.name);
  const pageData = directoryPage(filteredRestaurants, normalizeDirectoryQuery(new URLSearchParams()));
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="city-hero sun-page-hero compact-city-hero">
          <div className="page-sun" aria-hidden="true" />
          <p className="eyebrow">Nashville neighborhood</p>
          <h1>Explore <em>{neighborhood.name}.</em></h1>
          <div className="city-hero-meta">
            <p>{neighborhood.count.toLocaleString("en-US")} restaurants with scores and evidence strength. Facts come from the same published catalog as the directory.</p>
            <Link href={`/city/${citySlug}/map?neighborhood=${encodeURIComponent(neighborhood.name)}`}>Open filtered map</Link>
          </div>
        </section>
        <CityDirectory
          citySlug={citySlug}
          restaurants={pageData.items}
          facets={pageData.facets}
          query={pageData.query}
          pagination={pageData.pagination}
        />
      </main>
    </>
  );
}
