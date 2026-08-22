import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GlobalMap } from "@/app/components/GlobalMap";
import { SiteHeader } from "@/app/components/SiteChrome";
import { getPublishedCity } from "@/lib/demeter/catalog";
import { MAP_TILE_ATTRIBUTION, MAP_TILE_URL_DARK, MAP_TILE_URL_LIGHT } from "@/lib/demeter/map-config";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { directoryPage, normalizeDirectoryQuery } from "@/lib/demeter/discovery";
import { demeterScoreBand, scoreEvidenceLevel } from "@/lib/demeter/public-view";
import type { MapRestaurant } from "@/app/components/GlobalMap";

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
  const firstPage = directoryPage(snapshot.restaurants, normalizeDirectoryQuery(new URLSearchParams("pageSize=40")));
  const initialList: MapRestaurant[] = firstPage.items.map((place) => {
    const source = snapshot.restaurants.find((restaurant) => restaurant.id === place.id)!;
    return {
      id: place.id,
      citySlug: place.citySlug,
      slug: place.slug,
      name: place.name,
      address: place.address,
      cuisine: place.cuisine,
      neighborhood: place.neighborhood,
      latitude: source.latitude,
      longitude: source.longitude,
      priceLevel: place.priceLevel,
      demeterScore: place.demeterScore,
      evidenceLevel: scoreEvidenceLevel(source.scoreConfidence),
      scoreBand: demeterScoreBand(source.localFactor),
      website: source.website && /^https?:\/\//i.test(source.website) ? source.website : null,
    };
  });
  const neighborhoods = [...new Set(snapshot.restaurants.map((restaurant) => restaurant.neighborhood).filter((value) => value && value !== "Citywide"))].sort((a, b) => a.localeCompare(b));
  const cuisines = [...new Set(firstPage.facets.cuisines)];
  return (
    <div className="map-page">
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <GlobalMap
          bootstrap={{
            city: { centerLat: snapshot.city.centerLat, centerLng: snapshot.city.centerLng, name: snapshot.city.name, slug: snapshot.city.slug },
            catalogCount: snapshot.restaurants.length,
            facets: { neighborhoods, cuisines },
            initialList,
          }}
          tileUrlLight={MAP_TILE_URL_LIGHT}
          tileUrlDark={MAP_TILE_URL_DARK}
          attribution={MAP_TILE_ATTRIBUTION}
        />
      </main>
    </div>
  );
}
