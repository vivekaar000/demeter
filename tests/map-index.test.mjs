import assert from "node:assert/strict";
import test from "node:test";
import { cuisineFacets, filterRestaurantIndex, indexRestaurants } from "../lib/demeter/map-index.ts";

function restaurant(overrides = {}) {
  return {
    id: "place-1", cityId: "city-1", citySlug: "nashville", slug: "cafe-rojo", name: "Café Rojo", latitude: 36.16, longitude: -86.77,
    address: "12 Neighborhood Ave, Nashville, TN", neighborhood: "East Nashville", cuisine: "Mexican, Cafe", priceLevel: 1, rating: null, reviewCount: 0,
    website: null, phone: null, imageUrl: null, source: "legacy", sourceUrl: null, score: 18, localFactor: 82, demeterScore: 82, scoreConfidence: 48,
    signals: { priceInflation: 18, reviewLinguistics: 25, crowdDensity: 30, menuEngineering: 22, repeatLocalLoyalty: 20, attractionProximity: 24 },
    evidence: ["Neighborhood regulars return"], sourceCoverage: ["legacy"], localVotes: 0, visitorVotes: 0, lastAggregatedAt: 1,
    ...overrides,
  };
}

const all = { query: "", vibe: "all", neighborhood: "all", cuisine: "all", price: "all" };

test("indexes names, addresses, and cuisine facets without analysis-derived search terms", () => {
  const index = indexRestaurants([restaurant()]);
  assert.deepEqual(cuisineFacets(index), ["Café", "Mexican"]);
  assert.equal(filterRestaurantIndex(index, { ...all, query: "cafe neighborhood" }).length, 1);
  assert.equal(filterRestaurantIndex(index, { ...all, query: "regulars" }).length, 0);
  assert.equal(filterRestaurantIndex(index, { ...all, query: "sushi" }).length, 0);
});

test("combines cuisine, price, and plain-language vibe filters", () => {
  const index = indexRestaurants([
    restaurant(),
    restaurant({ id: "place-2", slug: "visitor-grill", name: "Visitor Grill", cuisine: "American", priceLevel: 4, localFactor: 34, demeterScore: 34, score: 66, neighborhood: "Downtown Nashville", signals: { priceInflation: 82, reviewLinguistics: 70, crowdDensity: 78, menuEngineering: 60, repeatLocalLoyalty: 76, attractionProximity: 88 } }),
    restaurant({ id: "place-3", slug: "west-side", name: "West Side", cuisine: "American", priceLevel: null, localFactor: 64, demeterScore: 64, neighborhood: "West Nashville" }),
  ]);
  assert.deepEqual(filterRestaurantIndex(index, { ...all, cuisine: "Mexican", price: "1" }).map((entry) => entry.name), ["Café Rojo"]);
  assert.deepEqual(filterRestaurantIndex(index, { ...all, price: "3-plus" }).map((entry) => entry.name), ["Visitor Grill"]);
  assert.deepEqual(filterRestaurantIndex(index, { ...all, price: "unlisted" }).map((entry) => entry.name), ["West Side"]);
  assert.deepEqual(filterRestaurantIndex(index, { ...all, vibe: "neighborhood-favorite" }).map((entry) => entry.name), ["Café Rojo"]);
  assert.deepEqual(filterRestaurantIndex(index, { ...all, vibe: "outside-downtown" }).map((entry) => entry.name), ["Café Rojo", "West Side"]);
});

test("normalizes outdated aliases and removes scraped cuisine noise", () => {
  const index = indexRestaurants([
    restaurant({ id: "place-3", cuisine: "oriental; coffee_shop" }),
    restaurant({ id: "place-4", cuisine: "This is an extremely long scraped sentence that is not a cuisine" }),
  ]);
  assert.deepEqual(cuisineFacets(index), ["Asian", "Coffee", "Other"]);
});
