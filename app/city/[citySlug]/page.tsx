import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CityDirectory } from "@/app/components/CityDirectory";
import { SiteFooter, SiteHeader } from "@/app/components/SiteChrome";
import { getPublishedCity } from "@/lib/demeter/catalog";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { directoryRestaurants } from "@/lib/demeter/public-view";
import { absoluteSiteUrl } from "@/lib/demeter/site";

export const revalidate = 3600;

export function generateStaticParams() {
  return [{ citySlug: "nashville" }];
}

export async function generateMetadata({ params }: { params: Promise<{ citySlug: string }> }): Promise<Metadata> {
  const { citySlug } = await params;
  const city = getPublishedCity(citySlug);
  if (!city) notFound();
  return {
    title: `${city.name} restaurant directory`,
    description: `Explore restaurants in ${city.name} by name, cuisine, neighborhood, and address, with a clear Demeter Score for local-vs-visitor fit.`,
    alternates: { canonical: `/city/${city.slug}` },
  };
}

export default async function CityPage({ params }: { params: Promise<{ citySlug: string }> }) {
  const { citySlug } = await params;
  const snapshot = await getPublicCitySnapshot(citySlug);
  if (!snapshot) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${snapshot.city.name} restaurant directory`,
    numberOfItems: snapshot.restaurants.length,
    itemListElement: snapshot.restaurants.map((place, index) => ({ "@type": "ListItem", position: index + 1, url: absoluteSiteUrl(`/city/${snapshot.city.slug}/${place.slug}`), name: place.name })),
  };
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section className="city-hero sun-page-hero">
        <div className="page-sun" aria-hidden="true" />
        <p className="eyebrow">Restaurant directory</p>
        <h1>Explore <em>{snapshot.city.name}.</em></h1>
        <div className="city-hero-meta">
        <p>{snapshot.restaurants.length.toLocaleString("en-US")} restaurants to browse by cuisine, neighborhood, address, and neighborhood fit. Compare the score with price and listing details before you commit to a meal.</p>
          <Link href={`/city/${snapshot.city.slug}/map`}>Open the map</Link>
        </div>
        </section>
        <CityDirectory citySlug={snapshot.city.slug} restaurants={directoryRestaurants(snapshot.restaurants)} />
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
