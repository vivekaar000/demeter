import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { analysisReportFileSchema, consolidateReports, deriveLocalFit } from "../lib/demeter/domain/score-reports.ts";

const reportFile = JSON.parse(readFileSync(new URL("../data/demeter-analysis-reports.json", import.meta.url), "utf8"));

test("analysis report artifact validates complete precomputed coverage", () => {
  const parsed = analysisReportFileSchema.parse(reportFile);
  assert.equal(parsed.schemaVersion, 2);
  assert.equal(parsed.scoreContractVersion, "demeter-precomputed-v2");
  assert.equal(parsed.reports.length, 1_501);
  assert.equal(parsed.reports.filter((report) => report.databaseRecord).length, 1_500);
  assert.equal(new Set(parsed.reports.filter((report) => report.catalogId).map((report) => report.catalogId)).size, 1_473);
});

test("duplicate catalog reports consolidate deterministically", () => {
  const rows = reportFile.reports.filter((report) => report.catalogId === "place_1d3wyo3");
  assert.equal(rows.length, 1);
  const second = { ...rows[0], id: "source:duplicate", score: 1, aiScore: 1, confidence: 20 };
  const consolidated = consolidateReports([rows[0], second]);
  const signals = Object.fromEntries(Object.keys(rows[0].signals).map((key) => [
    key,
    Math.round((rows[0].signals[key] * rows[0].confidence + rows[0].signals[key] * 20) / (rows[0].confidence + 20)),
  ]));
  assert.equal(consolidated.localFactor, deriveLocalFit(signals).score);
  assert.equal(consolidated.confidence, rows[0].confidence);
});

test("local-fit score is the equal-weight average of six inverted clues", () => {
  const signals = {
    priceInflation: 0,
    reviewLinguistics: 20,
    crowdDensity: 40,
    menuEngineering: 60,
    repeatLocalLoyalty: 80,
    attractionProximity: 100,
  };
  const result = deriveLocalFit(signals);
  assert.deepEqual(result.factors, {
    priceInflation: 100,
    reviewLinguistics: 80,
    crowdDensity: 60,
    menuEngineering: 40,
    repeatLocalLoyalty: 20,
    attractionProximity: 0,
  });
  assert.equal(result.score, 50);
});

test("invalid score ranges are rejected", () => {
  const invalid = structuredClone(reportFile);
  invalid.reports[0].score = 101;
  assert.throws(() => analysisReportFileSchema.parse(invalid));
});

test("unsafe website URLs are rejected at the data boundary", () => {
  const invalid = structuredClone(reportFile);
  invalid.reports[0].website = "javascript:alert(1)";
  assert.throws(() => analysisReportFileSchema.parse(invalid));
});

test("contract versions cannot silently drift", () => {
  const invalid = structuredClone(reportFile);
  invalid.scoreContractVersion = "demeter-precomputed-v1";
  assert.throws(() => analysisReportFileSchema.parse(invalid));
});
