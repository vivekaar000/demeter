import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { demeterScoreBand, scoreEvidenceLevel } from "../../lib/demeter/public-view";
import { releaseFileSchema } from "../../lib/demeter/domain/score-reports";

const RELEASE_PATH = resolve("data/releases/nashville.json");

function countBy<T extends string>(values: T[]): Record<T, number> {
  return values.reduce((counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }), {} as Record<T, number>);
}

export function auditRelease(rawJson = readFileSync(RELEASE_PATH, "utf8")) {
  const release = releaseFileSchema.parse(JSON.parse(rawJson));
  const restaurants = release.restaurants;
  const bands = countBy(restaurants.map((place) => demeterScoreBand(place.localFactor)));
  const evidence = countBy(restaurants.map((place) => scoreEvidenceLevel(place.scoreConfidence)));
  const scores = new Map<number, number>();
  for (const place of restaurants) {
    const score = Math.round(Math.max(0, Math.min(100, place.localFactor)));
    scores.set(score, (scores.get(score) ?? 0) + 1);
  }
  const mostFrequentScores = [...scores.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 10).map(([score, count]) => ({ score, count }));
  const missing = {
    price: restaurants.filter((place) => place.priceLevel == null).length,
    website: restaurants.filter((place) => !place.website).length,
    neighborhood: restaurants.filter((place) => !place.neighborhood).length,
    freshness: restaurants.filter((place) => !place.lastAnalyzedAt).length,
  };
  const crossTab = Object.fromEntries(["local", "mixed", "visitor"].map((band) => [
    band,
    Object.fromEntries(["high", "moderate", "limited"].map((level) => [
      level,
      restaurants.filter((place) => demeterScoreBand(place.localFactor) === band && scoreEvidenceLevel(place.scoreConfidence) === level).length,
    ])),
  ]));
  const limitedLocal = restaurants.filter((place) => place.scoreConfidence < 50 && place.localFactor >= 70).length;
  return { catalogCount: restaurants.length, bands, evidence, missing, mostFrequentScores, crossTab, limitedLocal };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify(auditRelease(), null, 2));
}
