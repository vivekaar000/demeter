import { NextResponse, type NextRequest } from "next/server";
import publicCatalogData from "./data/demeter-public-catalog.json";

type PublicRouteCatalog = {
  city: { slug: string };
  restaurants: Array<{ slug: string }>;
};

const publicCatalog = publicCatalogData as PublicRouteCatalog;
const publicRestaurantSlugs = new Set(publicCatalog.restaurants.map((restaurant) => restaurant.slug));
const localizedDirectories = new Set(["es", "fr", "it"]);

function notFoundResponse(request: NextRequest): NextResponse {
  const destination = request.nextUrl.clone();
  destination.pathname = "/_demeter-not-found";
  destination.search = "";
  return NextResponse.rewrite(destination, {
    status: 404,
    headers: { "X-Robots-Tag": "noindex" },
  });
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const segments = pathname.split("/").filter(Boolean);

  if (segments[0] === "city" && segments.length >= 2) {
    if (segments[1] !== publicCatalog.city.slug) return notFoundResponse(request);
    if (segments.length === 3 && segments[2] !== "map" && !publicRestaurantSlugs.has(segments[2])) {
      return notFoundResponse(request);
    }
  }

  if (segments[1] === "city") {
    const validLocalizedDirectory = segments.length === 3
      && localizedDirectories.has(segments[0])
      && segments[2] === publicCatalog.city.slug;
    if (!validLocalizedDirectory) return notFoundResponse(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/city/:path*", "/:locale/city/:path*"],
};
