import assert from "node:assert/strict";
import test from "node:test";
import { demeterScoreTier, demeterScoreTierLabel, PUBLIC_SCORE_COLORS } from "../lib/demeter/public-view.ts";

test("maps Demeter Scores to distinct, accessible presentation tiers", () => {
  assert.equal(demeterScoreTier(100), "high");
  assert.equal(demeterScoreTier(90), "high");
  assert.equal(demeterScoreTier(89), "strong");
  assert.equal(demeterScoreTier(75), "strong");
  assert.equal(demeterScoreTier(74), "medium");
  assert.equal(demeterScoreTier(50), "medium");
  assert.equal(demeterScoreTier(49), "low");
  assert.equal(demeterScoreTier(0), "low");
  assert.equal(new Set(Object.values(PUBLIC_SCORE_COLORS)).size, 4);
  assert.equal(demeterScoreTierLabel(93), "Strong local fit");
  assert.equal(demeterScoreTierLabel(19), "Visitor-leaning fit");
});
