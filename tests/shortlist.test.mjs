import assert from "node:assert/strict";
import test from "node:test";
import { addShortlistItem, parseShortlistSlugs } from "../lib/demeter/shortlist.ts";

test("deduplicates and caps local shortlist at four", () => {
  const first = addShortlistItem({ version: 1, citySlug: "nashville", restaurantSlugs: ["a"], updatedAt: 1 }, "b");
  assert.deepEqual(first.restaurantSlugs, ["a", "b"]);
  let state = { version: 1, citySlug: "nashville", restaurantSlugs: [], updatedAt: 0 };
  for (const slug of ["a", "b", "c", "d"]) state = addShortlistItem(state, slug);
  assert.deepEqual(state.restaurantSlugs, ["a", "b", "c", "d"]);
  const duplicate = addShortlistItem(state, "d");
  assert.deepEqual(duplicate.restaurantSlugs, ["a", "b", "c", "d"]);
});

test("parses shareable compare URLs safely", () => {
  const valid = new Map([["a", { slug: "a" }], ["b", { slug: "b" }]]);
  assert.deepEqual(parseShortlistSlugs("a,b", valid), ["a", "b"]);
  assert.equal(parseShortlistSlugs("a,b,a,c", valid), null);
  assert.equal(parseShortlistSlugs("a,missing", valid), null);
});
