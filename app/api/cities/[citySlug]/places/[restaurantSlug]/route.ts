import { NextResponse } from "next/server";
import { getPublicRestaurant } from "@/lib/demeter/public-catalog";
import { publicCuisineLabel, publicScoreInsight, publicWebsiteUrl } from "@/lib/demeter/public-view";
import { jsonApiError } from "@/lib/demeter/api-response";

/** Exposes one curated restaurant without leaking internal evidence or publisher records. */
export async function GET(_: Request, { params }: { params: Promise<{ citySlug: string; restaurantSlug: string }> }) {
  try {
    const { citySlug, restaurantSlug } = await params;
    const result = await getPublicRestaurant(citySlug, restaurantSlug);
    if (!result) return NextResponse.json({ error: "That restaurant is not published." }, { status: 404 });
    const { place, snapshot } = result;
    return NextResponse.json({
      city: { name: snapshot.city.name, slug: snapshot.city.slug },
      restaurant: {
        address: place.address,
        cuisine: publicCuisineLabel(place.cuisine),
        name: place.name,
        neighborhood: place.neighborhood,
        priceLevel: place.priceLevel,
        slug: place.slug,
        website: publicWebsiteUrl(place.website),
      },
      demeterScore: publicScoreInsight(place),
    }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return jsonApiError("The restaurant could not be loaded", 502);
  }
}
