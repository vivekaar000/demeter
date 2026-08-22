import assert from "node:assert/strict";
import test from "node:test";
import {
  demeterScoreBand,
  demeterScoreBandLabel,
  PUBLIC_DARK_SCORE_COLORS,
  PUBLIC_EVIDENCE_LEVELS,
  PUBLIC_SCORE_BANDS,
  PUBLIC_SCORE_COLORS,
  scoreEvidenceLevel,
} from "../lib/demeter/public-view.ts";

test("classifies Demeter Scores with the canonical three-band contract", () => {
  assert.equal(demeterScoreBand(100), "local");
  assert.equal(demeterScoreBand(70), "local");
  assert.equal(demeterScoreBand(69), "mixed");
  assert.equal(demeterScoreBand(40), "mixed");
  assert.equal(demeterScoreBand(39), "visitor");
  assert.equal(demeterScoreBand(0), "visitor");
  assert.equal(demeterScoreBand(-12), "visitor");
  assert.equal(demeterScoreBand(112), "local");
});

test("derives score-band labels and ranges from one definition", () => {
  assert.deepEqual(PUBLIC_SCORE_BANDS.map((band) => band.value), ["local", "mixed", "visitor"]);
  assert.deepEqual(PUBLIC_SCORE_BANDS.map((band) => band.min), [70, 40, 0]);
  assert.equal(demeterScoreBandLabel("local"), "Local-leaning fit");
  assert.equal(demeterScoreBandLabel("mixed"), "Mixed fit");
  assert.equal(demeterScoreBandLabel("visitor"), "Visitor-leaning fit");
});

test("classifies score confidence as separate evidence levels", () => {
  assert.equal(scoreEvidenceLevel(100), "high");
  assert.equal(scoreEvidenceLevel(75), "high");
  assert.equal(scoreEvidenceLevel(74), "moderate");
  assert.equal(scoreEvidenceLevel(50), "moderate");
  assert.equal(scoreEvidenceLevel(49), "limited");
  assert.equal(scoreEvidenceLevel(0), "limited");
  assert.equal(scoreEvidenceLevel(-5), "limited");
  assert.equal(scoreEvidenceLevel(150), "high");
});

test("derives evidence labels and ranges from one definition", () => {
  assert.deepEqual(PUBLIC_EVIDENCE_LEVELS.map((level) => level.value), ["high", "moderate", "limited"]);
  assert.deepEqual(PUBLIC_EVIDENCE_LEVELS.map((level) => level.min), [75, 50, 0]);
  assert.deepEqual(PUBLIC_EVIDENCE_LEVELS.map((level) => level.label), ["High evidence", "Moderate evidence", "Limited evidence"]);
});

test("uses three distinct score colors in light and dark modes", () => {
  assert.equal(new Set(Object.values(PUBLIC_SCORE_COLORS)).size, 3);
  assert.equal(new Set(Object.values(PUBLIC_DARK_SCORE_COLORS)).size, 3);
});
