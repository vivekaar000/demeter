import assert from "node:assert/strict";
import test from "node:test";
import { clusterMapPoints } from "../lib/demeter/map-cluster.ts";

function point(id, latitude, longitude, score = 80, confidence = 90) {
  return { id, slug: id, name: `Place ${id}`, latitude, longitude, demeterScore: score, evidenceLevel: confidence >= 75 ? "high" : "moderate" };
}

test("returns empty and single-point results", () => {
  assert.deepEqual(clusterMapPoints([], { west: -87, south: 35, east: -85, north: 37 }, 11), []);
  const one = clusterMapPoints([point("a", 36.16, -86.77)], { west: -87, south: 35, east: -85, north: 37 }, 11);
  assert.equal(one.length, 1);
  assert.equal(one[0].kind, "restaurant");
});

test("clusters nearby points with deterministic centroid bounds and IDs", () => {
  const features = clusterMapPoints([
    point("b", 36.1601, -86.7701),
    point("a", 36.1599, -86.7699),
    point("c", 37.5, -85.5),
  ], { west: -88, south: 35, east: -84.5, north: 39 }, 14);
  const clusters = features.filter((feature) => feature.kind === "cluster");
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].count, 2);
  assert.equal(clusters[0].id.startsWith("cluster:14:"), true);
  assert.equal(features.filter((feature) => feature.kind === "restaurant").length, 1);
});

test("excludes points outside bbox and caps feature count", () => {
  const outside = clusterMapPoints([point("far", 20, 20)], { west: -87, south: 35, east: -85, north: 37 }, 10);
  assert.deepEqual(outside, []);
  const many = Array.from({ length: 600 }, (_, index) => point(`p${index}`, 35 + (index % 200) / 100, -86 + Math.floor(index / 100) / 50));
  const capped = clusterMapPoints(many, { west: -87, south: 34.5, east: -85, north: 37 }, 8);
  assert.ok(capped.length <= 250);
});

test("does not mutate input", () => {
  const input = [point("stable", 36.2, -86.7)];
  const before = structuredClone(input);
  clusterMapPoints(input, { west: -87, south: 35, east: -85, north: 37 }, 10);
  assert.deepEqual(input, before);
});
