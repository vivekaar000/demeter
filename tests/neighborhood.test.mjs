import assert from "node:assert/strict";
import test from "node:test";
import { neighborhoodCatalog } from "../lib/demeter/neighborhood.ts";

test("derives only eligible neighborhoods deterministically", () => {
  const restaurants = Array.from({ length: 12 }, (_, index) => ({
    id: `place-${index}`, slug: `slug-${index}`, name: `Place ${index}`, address: `${index} Street`,
    cuisine: index % 2 ? "Mexican" : "American", neighborhood: index < 10 ? "East Nashville" : "Downtown",
    priceLevel: 1, demeterScore: 80, scoreBand: "local", evidenceLevel: "high", lastAnalyzedAt: 1,
  }));
  const catalog = neighborhoodCatalog(restaurants);
  assert.deepEqual(catalog.map((entry) => entry.slug), ["east-nashville"]);
  assert.equal(catalog[0].count, 10);
});
