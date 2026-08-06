import { NextResponse } from "next/server";
import { defaultPublishedCity, getPublishedCity } from "@/lib/demeter/catalog";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { mapSnapshot } from "@/lib/demeter/public-view";

/** Resolves a public city alias, then projects the internal snapshot into the map-safe DTO. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("city") || url.searchParams.get("q") || defaultPublishedCity().slug).trim().slice(0, 120);
  const city = getPublishedCity(query);
  if (!city) return NextResponse.json({ error: "That city is not published." }, { status: 404 });
  try {
    const snapshot = await getPublicCitySnapshot(city.slug);
    if (!snapshot) return NextResponse.json({ error: "That city is not published." }, { status: 404 });
    return NextResponse.json(mapSnapshot(snapshot), {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
        "Vercel-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "The restaurant map could not be loaded" },
      { status: 502 },
    );
  }
}
