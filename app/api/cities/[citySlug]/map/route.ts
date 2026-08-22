import { NextResponse } from "next/server";
import { clusterMapPoints, type MapPoint } from "@/lib/demeter/map-cluster";
import { scoreEvidenceLevel } from "@/lib/demeter/public-view";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";

export const dynamic = "force-dynamic";

type MapQuery = {
  q: string; neighborhood: string; cuisine: string; price: string; score: string; evidence: string; area: string;
};

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function readBounds(searchParams: URLSearchParams): [number, number, number, number] | null {
  const values = (searchParams.get("bbox") ?? "").split(",").map(Number);
  if (values.length !== 4 || !values.every(Number.isFinite)) return null;
  const [west, south, east, north] = values;
  if (west >= east || south >= north || west < -180 || east > 180 || south < -90 || north > 90) return null;
  return values as [number, number, number, number];
}

type MapSourceRestaurant = {
  id: string; name: string; address: string; cuisine: string; neighborhood: string; latitude: number; longitude: number;
  priceLevel: number | null; localFactor: number; scoreConfidence: number;
};

function visiblePoint(point: MapSourceRestaurant, query: MapQuery): boolean {
  if (query.neighborhood !== "all" && point.neighborhood !== query.neighborhood) return false;
  if (query.cuisine !== "all" && !point.cuisine.toLowerCase().includes(query.cuisine.toLowerCase())) return false;
  if (query.price === "unlisted" && point.priceLevel != null) return false;
  if (["1", "2"].includes(query.price) && point.priceLevel !== Number(query.price)) return false;
  if (query.price === "3-plus" && !(point.priceLevel != null && point.priceLevel >= 3)) return false;
  if (query.score !== "all" && point.localFactor < ({ local: 70, mixed: 40, visitor: 0 } as Record<string, number>)[query.score]) return false;
  if (query.evidence !== "all" && scoreEvidenceLevel(point.scoreConfidence ?? 0) !== query.evidence) return false;
  if (query.area === "outside-downtown" && point.neighborhood.toLowerCase().includes("downtown")) return false;
  if (query.q) {
    const haystack = `${point.name} ${point.cuisine} ${point.neighborhood} ${point.address}`.toLowerCase();
    for (const token of query.q.split(/\s+/).filter(Boolean)) if (!haystack.includes(token)) return false;
  }
  return true;
}

export async function GET(request: Request, { params }: { params: Promise<{ citySlug: string }> }) {
  try {
    const { citySlug } = await params;
    const snapshot = await getPublicCitySnapshot(citySlug);
    if (!snapshot) return errorResponse("City not found", 404);
    const searchParams = new URL(request.url).searchParams;
    const bounds = readBounds(searchParams);
    if (!bounds) return errorResponse("Invalid bbox", 400);
    const zoomRaw = Number(searchParams.get("zoom"));
    if (!Number.isFinite(zoomRaw)) return errorResponse("Invalid zoom", 400);
    const query: MapQuery = {
      q: searchParams.get("q") ?? "",
      neighborhood: searchParams.get("neighborhood") ?? "all",
      cuisine: searchParams.get("cuisine") ?? "all",
      price: searchParams.get("price") ?? "all",
      score: searchParams.get("score") ?? "all",
      evidence: searchParams.get("evidence") ?? "all",
      area: searchParams.get("area") ?? "all",
    };
    const points: MapPoint[] = [];
    let totalMatches = 0;
    for (const restaurant of snapshot.restaurants) {
      if (!visiblePoint(restaurant, query)) continue;
      totalMatches += 1;
      if (restaurant.longitude >= bounds[0] - 1 && restaurant.longitude <= bounds[2] + 1 && restaurant.latitude >= bounds[1] - 1 && restaurant.latitude <= bounds[3] + 1) {
        points.push({
          id: restaurant.id,
          slug: restaurant.slug,
          name: restaurant.name,
          latitude: restaurant.latitude,
          longitude: restaurant.longitude,
          demeterScore: Math.round(Math.max(0, Math.min(100, restaurant.localFactor))),
          evidenceLevel: scoreEvidenceLevel(restaurant.scoreConfidence),
        });
      }
    }
    const features = clusterMapPoints(points, bounds, zoomRaw);
    return NextResponse.json({
      features,
      totalMatches,
      visibleMatches: points.length,
      generatedAt: Date.now(),
    }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return errorResponse("Map request failed", 502);
  }
}
