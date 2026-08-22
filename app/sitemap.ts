import type { MetadataRoute } from "next";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { neighborhoodCatalog } from "@/lib/demeter/neighborhood";
import { absoluteSiteUrl } from "@/lib/demeter/site";

export const revalidate = 86400;

const publicRoutes = [
  ["/", 1, "weekly"],
  ["/city/nashville/map", 0.9, "daily"],
  ["/city/nashville", 0.9, "daily"],
  ["/about", 0.6, "monthly"],
  ["/es/city/nashville", 0.5, "weekly"],
  ["/fr/city/nashville", 0.5, "weekly"],
  ["/it/city/nashville", 0.5, "weekly"],
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const publicPages = publicRoutes.map(([pathname, priority, changeFrequency]) => ({
    url: absoluteSiteUrl(pathname),
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));
  const snapshot = await getPublicCitySnapshot("nashville");
  if (!snapshot) return publicPages;
  const neighborhoodPages: MetadataRoute.Sitemap = neighborhoodCatalog(snapshot.restaurants).map((entry) => ({
    url: absoluteSiteUrl(`/city/nashville/neighborhood/${entry.slug}`),
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  const restaurantPages: MetadataRoute.Sitemap = snapshot.restaurants.map((restaurant) => ({
    url: absoluteSiteUrl(`/city/${snapshot.city.slug}/${restaurant.slug}`),
    lastModified: new Date(restaurant.lastAggregatedAt),
    changeFrequency: "weekly",
    priority: 0.7,
  }));
  return [...publicPages, ...neighborhoodPages, ...restaurantPages];
}
