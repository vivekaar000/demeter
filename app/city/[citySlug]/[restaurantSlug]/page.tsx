import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SiteFooter, SiteHeader } from "@/app/components/SiteChrome";
import { getPublicRestaurant } from "@/lib/demeter/public-catalog";
import { demeterScoreTier, demeterScoreTierLabel, publicCuisineLabel, publicFreshnessLabel, publicLocalCues, publicScoreBreakdown, publicScoreInsight, publicWebsiteUrl } from "@/lib/demeter/public-view";
import { absoluteSiteUrl } from "@/lib/demeter/site";

export const revalidate = 3600;

const readPlace = cache(async function readPlace(citySlug: string, restaurantSlug: string) {
  return getPublicRestaurant(citySlug, restaurantSlug);
});

export async function generateMetadata({ params }: { params: Promise<{ citySlug: string; restaurantSlug: string }> }): Promise<Metadata> {
  const { citySlug, restaurantSlug } = await params;
  const result = await readPlace(citySlug, restaurantSlug);
  if (!result) notFound();
  const { place, snapshot } = result;
  return {
    title: { absolute: `${place.name} in ${snapshot.city.name} | Demeter` },
    description: `See the Demeter Score and local-fit details for ${place.name} in ${snapshot.city.name}.`,
    alternates: { canonical: `/city/${snapshot.city.slug}/${place.slug}` },
  };
}

export default async function RestaurantPage({ params }: { params: Promise<{ citySlug: string; restaurantSlug: string }> }) {
  const { citySlug, restaurantSlug } = await params;
  const result = await readPlace(citySlug, restaurantSlug);
  if (!result) notFound();
  const { place, snapshot } = result;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;
  const website = publicWebsiteUrl(place.website);
  const cuisine = publicCuisineLabel(place.cuisine);
  const insight = publicScoreInsight(place);
  const issue = `/report?restaurant=${encodeURIComponent(place.name)}&city=${encodeURIComponent(snapshot.city.name)}&returnTo=${encodeURIComponent(`/city/${snapshot.city.slug}/${place.slug}`)}`;
  const localCues = publicLocalCues(place);
  const scoreBreakdown = publicScoreBreakdown(place);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: place.name,
    url: absoluteSiteUrl(`/city/${snapshot.city.slug}/${place.slug}`),
    address: place.address,
    servesCuisine: cuisine,
    geo: { "@type": "GeoCoordinates", latitude: place.latitude, longitude: place.longitude },
  };
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <article className="restaurant-note">
        <header className="restaurant-head sun-page-hero">
          <div className="page-sun" aria-hidden="true" />
          <div className="restaurant-title">
            <p className="eyebrow">Restaurant listing</p>
            <h1>{place.name}</h1>
            <p>{cuisine} · {place.neighborhood}<br />{place.address}</p>
          </div>
          <div className="restaurant-score" data-band={insight.band} data-score-tier={demeterScoreTier(insight.value)} aria-label={`Demeter Score ${insight.value} out of 100, ${demeterScoreTierLabel(insight.value)}, ${insight.confidence.toLocaleLowerCase()} confidence`}>
            <span>Demeter Score</span>
            <strong>{insight.value}</strong>
            <small>{insight.confidence} confidence<br />Audience fit estimate</small>
          </div>
        </header>

        <section className="score-explanation" aria-labelledby="score-explanation-title">
          <p className="eyebrow">What the score means</p>
          <h2 id="score-explanation-title">{insight.heading}</h2>
          <p>{insight.summary} The score is deterministic: the same published restaurant details are run through the same rubric each time. It estimates audience fit, not food quality, hospitality, or whether a restaurant is “good.”</p>
        </section>

        <section className="score-method" aria-labelledby="score-method-title">
          <header>
            <div><p className="eyebrow">The score, made clear</p><h2 id="score-method-title">Six equal clues.</h2></div>
            <p>Each clue is read from 0 to 100 for local fit. Demeter averages them equally, so no single clue can decide the result.</p>
          </header>
          <div className="score-method-grid">
            {scoreBreakdown.map((factor) => <article key={factor.label}><div><h3>{factor.label}</h3><span>{factor.weight}</span></div><strong>{factor.value}</strong><p>{factor.detail}</p></article>)}
          </div>
          <p className="score-formula"><strong>Demeter Score</strong> = round((Price context + Local language + Surrounding activity + Menu character + Repeat-local clues + Nearby attractions) ÷ 6). Higher scores mean the public details lean more toward repeat local life; they do not rate food quality.</p>
        </section>

        <section className="local-cues-section" aria-labelledby="local-cues-title">
          <header>
            <div><p className="eyebrow">Before you go</p><h2 id="local-cues-title">Find your kind of place.</h2></div>
            <p>Use the score with these practical local cues to compare neighborhood fit, visitor traffic, and value for your visit.</p>
          </header>
          <div className="local-cue-grid">
            {localCues.map((factor) => <article key={factor.title} data-status={factor.status}><h3>{factor.title}</h3><p>{factor.detail}</p></article>)}
          </div>
          <p className="local-cue-source">{publicFreshnessLabel(place.lastAnalyzedAt)} · Based on public restaurant and neighborhood details. Details can change, so confirm hours, pricing, and availability with the restaurant before you go.</p>
        </section>

        {(insight.goodSigns.length > 0 || insight.watchOuts.length > 0) && (
          <section className="score-evidence" aria-labelledby="score-evidence-title">
            <header>
              <div><p className="eyebrow">Details behind the score</p><h2 id="score-evidence-title">What shaped the score.</h2></div>
              <p>Clues from the restaurant and its neighborhood</p>
            </header>
            <div className="score-evidence-grid">
              <article data-theme="good">
                <h3>Stronger local clues</h3>
                {insight.goodSigns.length ? <ul>{insight.goodSigns.map((theme) => <li key={`${theme.title}:${theme.detail}`}><strong>{theme.title}</strong>{theme.detail !== theme.title && <span>{theme.detail}</span>}</li>)}</ul> : <p>No distinct local clue was available.</p>}
              </article>
              <article data-theme="watch">
                <h3>Things to consider</h3>
                {insight.watchOuts.length ? <ul>{insight.watchOuts.map((theme) => <li key={`${theme.title}:${theme.detail}`}><strong>{theme.title}</strong>{theme.detail !== theme.title && <span>{theme.detail}</span>}</li>)}</ul> : <p>No distinct visitor-leaning clue was available.</p>}
              </article>
            </div>
          </section>
        )}

        <section className="evidence-grid" aria-label="Restaurant details">
          <div><p className="eyebrow">Restaurant details</p><p>{cuisine}</p><p>{place.neighborhood}</p>{place.priceLevel != null && <p>{"$".repeat(Math.max(1, Math.min(4, place.priceLevel)))}</p>}</div>
          <div><p className="eyebrow">Visit</p><a href={directions} rel="noreferrer" target="_blank">Get directions</a>{website ? <a href={website} rel="noreferrer" target="_blank">Visit official website</a> : <p className="detail-muted">Official website not listed</p>}</div>
          <div><p className="eyebrow">Keep it accurate</p><p>Seen something that needs correcting?</p><Link href={issue}>Report a listing issue</Link><Link href={`/city/${snapshot.city.slug}/map?place=${encodeURIComponent(place.slug)}`}>Return to the map</Link></div>
        </section>
        </article>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
