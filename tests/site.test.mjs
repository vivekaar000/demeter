import assert from "node:assert/strict";
import test from "node:test";
import { safeInternalPath } from "../lib/demeter/site.ts";

test("accepts only safe internal paths and preserves query/hash", () => {
  assert.equal(safeInternalPath("/city/nashville"), "/city/nashville");
  assert.equal(safeInternalPath("/report?a=b#form"), "/report?a=b#form");
  assert.equal(safeInternalPath("//example.com"), "/city/nashville");
  assert.equal(safeInternalPath("https://example.com"), "/city/nashville");
  assert.equal(safeInternalPath(""), "/city/nashville");
  assert.equal(safeInternalPath(null), "/city/nashville");
  assert.equal(safeInternalPath("/../escape"), "/city/nashville");
});
