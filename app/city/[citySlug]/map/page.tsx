import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GlobalMap } from "@/app/components/GlobalMap";
import { SiteHeader } from "@/app/components/SiteChrome";
import { getPublishedCity } from "@/lib/demeter/catalog";
import { MAP_TILE_ATTRIBUTION, MAP_TILE_URL_DARK, MAP_TILE_URL_LIGHT } from "@/lib/demeter/map-config";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { mapSnapshot } from "@/lib/demeter/public-view";

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ citySlug: string }> }): Promise<Metadata> {
  const { citySlug } = await params;
  const city = getPublishedCity(citySlug);
  if (!city) notFound();
  return {
    title: `${city.name} restaurant guide`,
    description: `Explore restaurants across ${city.name} by name, cuisine, neighborhood, and location, with a clear Demeter Score for local-vs-visitor fit.`,
    alternates: { canonical: `/city/${city.slug}/map` },
  };
}

export default async function CityMapPage({ params }: { params: Promise<{ citySlug: string }> }) {
  const { citySlug } = await params;
  const snapshot = await getPublicCitySnapshot(citySlug);
  if (!snapshot) notFound();
  return (
    <div className="map-page">
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <GlobalMap
          initialSnapshot={mapSnapshot(snapshot)}
          tileUrlLight={MAP_TILE_URL_LIGHT}
          tileUrlDark={MAP_TILE_URL_DARK}
          attribution={MAP_TILE_ATTRIBUTION}
        />
      </main>
    </div>
  );
}
