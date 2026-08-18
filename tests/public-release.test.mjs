import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { deriveLocalFit } from "../lib/demeter/domain/score-reports.ts";
import { getPublicCitySnapshot, getPublicRestaurant } from "../lib/demeter/public-catalog.ts";
import { mapSnapshot, publicScoreBreakdown, publicScoreInsight } from "../lib/demeter/public-view.ts";

const release = JSON.parse(readFileSync(new URL("../data/releases/nashville.json", import.meta.url), "utf8"));
const baseline = JSON.parse(readFileSync(new URL("./fixtures/public-baseline.json", import.meta.url), "utf8"));

test("release contains complete current public catalog", async () => {
  const snapshot = await getPublicCitySnapshot("nashville");
  assert.ok(snapshot);
  assert.equal(Object.isFrozen(snapshot.restaurants), true);
  assert.equal(Object.isFrozen(snapshot.restaurants[0]), true);
  assert.equal(snapshot.restaurants.length, 1_473);
  assert.equal(snapshot.city.restaurantCount, 1_473);
  assert.deepEqual(snapshot.restaurants.map((restaurant) => restaurant.id).toSorted(), release.restaurants.map((restaurant) => restaurant.id).toSorted());
  assert.deepEqual(snapshot.restaurants.map((restaurant) => restaurant.slug).toSorted(), release.restaurants.map((restaurant) => restaurant.slug).toSorted());
  const baselineById = new Map(baseline.restaurants.map((restaurant) => [restaurant.id, restaurant]));
  assert.deepEqual(snapshot.restaurants.map(({ id, slug, localFactor, score, scoreConfidence }) => ({ id, slug, localFactor, score, scoreConfidence })).toSorted((left, right) => left.id.localeCompare(right.id)), [...baselineById.values()].toSorted((left, right) => left.id.localeCompare(right.id)));
  for (const restaurant of snapshot.restaurants) assert.equal(restaurant.localFactor, deriveLocalFit(restaurant.signals).score);
});

test("public release reads never call providers or databases", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("unexpected network access"); };
  try {
    const result = await getPublicRestaurant("nashville", release.restaurants[0].slug);
    assert.ok(result);
    assert.equal(result.place.id, release.restaurants[0].id);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("public DTO allowlist excludes operator and provenance fields", async () => {
  const snapshot = await getPublicCitySnapshot("nashville");
  assert.ok(snapshot);
  const map = mapSnapshot(snapshot);
  const detail = publicScoreInsight(snapshot.restaurants[0]);
  assert.equal(map.restaurants.length, 1_473);
  assert.equal(detail.value, snapshot.restaurants[0].localFactor);
  assert.equal("model" in map.restaurants[0], false);
  assert.equal("sourceCoverage" in map.restaurants[0], false);
  assert.equal("analysisRunId" in map.restaurants[0], false);
  assert.equal("generatorLabel" in detail, false);
  assert.equal(publicScoreBreakdown(snapshot.restaurants[0]).length, 6);
  assert.ok(publicScoreBreakdown(snapshot.restaurants[0]).every((factor) => factor.weight === "Equal 1/6"));
});

test("public insight copy excludes publisher and processing vocabulary", async () => {
  const snapshot = await getPublicCitySnapshot("nashville");
  assert.ok(snapshot);
  const forbidden = /pre[- ]?computed|cached|optimized|computed data|scanned|backend|internal|algorithmic|restaurant intelligence|tourist targeting|\bAI\b|\bIA\b|\bmodel\b|prompt|instruction|system message|user query|\bAPI\b|\bJSON\b|debug|trace|structured|catalog|signal|density|proximity|inflation|engineering|metric|indicator/i;
  for (const restaurant of snapshot.restaurants) {
    const insight = publicScoreInsight(restaurant);
    const copy = [insight.summary, ...insight.goodSigns.flatMap(({ title, detail }) => [title, detail]), ...insight.watchOuts.flatMap(({ title, detail }) => [title, detail])].join(" ");
    assert.doesNotMatch(copy, forbidden, `${restaurant.name} exposed publisher vocabulary`);
  }
});

test("public website projections allow only safe navigable protocols", async () => {
  const snapshot = await getPublicCitySnapshot("nashville");
  assert.ok(snapshot);
  for (const restaurant of snapshot.restaurants) {
    if (restaurant.website) assert.match(restaurant.website, /^https?:\/\//);
  }
});

test("unknown city and restaurant stay unavailable", async () => {
  assert.equal(await getPublicCitySnapshot("paris"), null);
  assert.equal(await getPublicRestaurant("nashville", "not-a-real-restaurant"), null);
});
