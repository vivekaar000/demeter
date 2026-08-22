import assert from "node:assert/strict";
import test from "node:test";
import {
  directoryPage,
  normalizeDirectoryQuery,
} from "../lib/demeter/discovery.ts";
import { directoryRestaurants } from "../lib/demeter/public-view.ts";

function restaurant(overrides = {}) {
  return {
    id: "place-1", cityId: "city-1", citySlug: "nashville", slug: "cafe-rojo", name: "Café Rojo", latitude: 36.16, longitude: -86.77,
    address: "12 Neighborhood Ave, Nashville, TN", neighborhood: "East Nashville", cuisine: "Mexican, Cafe", priceLevel: 1, rating: null, reviewCount: 0,
    website: null, phone: null, imageUrl: null, source: "legacy", sourceUrl: null, score: 18, localFactor: 82, demeterScore: 82, scoreConfidence: 48,
    signals: { priceInflation: 18, reviewLinguistics: 25, crowdDensity: 30, menuEngineering: 22, repeatLocalLoyalty: 20, attractionProximity: 24 },
    evidence: ["Neighborhood regulars return"], sourceCoverage: ["legacy"], localVotes: 0, visitorVotes: 0, lastAggregatedAt: 1, lastAnalyzedAt: 100,
    scoreVersion: "demeter-precomputed-v2", aiLocalFactor: 82, analysisAudience: "local",
    analysisGoodSigns: [], analysisWatchOuts: [], analysisSummary: "",
    ...overrides,
  };
}

const places = [
  restaurant(),
  restaurant({ id: "place-2", slug: "visitor-grill", name: "Visitor Grill", cuisine: "American", priceLevel: 4, localFactor: 34, demeterScore: 34, score: 66, neighborhood: "Downtown Nashville", scoreConfidence: 90, analysisAudience: "visitor" }),
  restaurant({ id: "place-3", slug: "west-side", name: "West Side", cuisine: "American", priceLevel: null, localFactor: 64, demeterScore: 64, neighborhood: "West Nashville", scoreConfidence: 62 }),
];

function query(overrides = {}) {
  return { q: "", neighborhood: "all", cuisine: "all", price: "all", score: "all", evidence: "all", area: "all", sort: "recommended", page: 1, pageSize: 24, ...overrides };
}

test("normalizes and validates every discovery parameter", () => {
  assert.deepEqual(normalizeDirectoryQuery(new URLSearchParams("q=  Café   rojo &price=nope&score=local&evidence=limited&sort=name-asc&page=0")), query({ q: "cafe rojo", price: "all", score: "local", evidence: "limited", sort: "name-asc", page: 1 }));
  assert.equal(normalizeDirectoryQuery(new URLSearchParams("q=x".repeat(60))).q.length, 100);
});

test("searches normalized public fields without private evidence text", () => {
  assert.deepEqual(directoryPage(places, query({ q: "cafe rojo" })).items.map((place) => place.name), ["Café Rojo"]);
});

test("filters by canonical score band and separate evidence level", () => {
  const results = directoryRestaurants(places);
  assert.deepEqual(directoryPage(places, query({ score: "local" })).items.map((place) => place.name), ["Café Rojo"]);
  assert.deepEqual(directoryPage(places, query({ evidence: "high" })).items.map((place) => place.name), ["Visitor Grill"]);
  assert.equal(results[0].scoreBand, "local");
  assert.equal(results[0].evidenceLevel, "limited");
});

test("sorts recommended results by evidence before raw score", () => {
  assert.deepEqual(directoryPage(places, query()).items.map((place) => place.name), ["Visitor Grill", "West Side", "Café Rojo"]);
});

test("paginates deterministically at fixed page sizes", () => {
  const page = directoryPage(places, query({ pageSize: 40 }));
  assert.deepEqual(page.items.map((place) => place.name), ["Visitor Grill", "West Side", "Café Rojo"]);
  assert.deepEqual(page.pagination, { page: 1, pageSize: 40, totalItems: 3, totalPages: 1 });
});

test("projects public results without private fields", () => {
  const result = directoryPage(places, query()).items[0];
  const allowed = ["id", "citySlug", "slug", "name", "address", "cuisine", "neighborhood", "priceLevel", "demeterScore", "scoreBand", "evidenceLevel", "lastAnalyzedAt"];
  assert.deepEqual(Object.keys(result).sort(), allowed.sort());
});
