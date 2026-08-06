import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { insertScoreBatch, openOperatorDatabase, readBatch } from "../tools/scores/db.ts";
import { batchIdForHash, parseAnalysisReportFile, readAnalysisReportFile, sourceHash, validateReportCoverage } from "../tools/scores/pipeline.ts";

const raw = readFileSync(new URL("../data/demeter-analysis-reports.json", import.meta.url), "utf8");
const file = parseAnalysisReportFile(JSON.parse(raw));

test("SQLite operator import is transactional and readable", () => {
  const databasePath = join(mkdtempSync(join(tmpdir(), "demeter-operator-")), "operator.sqlite");
  const database = openOperatorDatabase(databasePath);
  const hash = sourceHash(raw);
  const batchId = batchIdForHash(hash);
  insertScoreBatch(database, file, batchId, hash);
  const stored = readBatch(database, batchId);
  assert.ok(stored);
  assert.equal(stored.reports.length, 1_501);
  assert.equal(stored.reports.filter((report) => report.databaseRecord).length, 1_500);
  database.close();
});

test("operator database rejects unsupported schema versions", () => {
  const databasePath = join(mkdtempSync(join(tmpdir(), "demeter-operator-")), "operator.sqlite");
  const database = openOperatorDatabase(databasePath);
  database.pragma("user_version = 99");
  database.close();
  assert.throws(() => openOperatorDatabase(databasePath), /Unsupported operator database version/);
});

test("malformed JSON fails before SQLite is opened", () => {
  const directory = mkdtempSync(join(tmpdir(), "demeter-import-"));
  const reportPath = join(directory, "broken.json");
  writeFileSync(reportPath, "{", "utf8");
  assert.throws(() => readAnalysisReportFile(reportPath), /not valid JSON/);
});

test("duplicate report rows roll back the entire import transaction", () => {
  const databasePath = join(mkdtempSync(join(tmpdir(), "demeter-operator-")), "operator.sqlite");
  const database = openOperatorDatabase(databasePath);
  const invalid = structuredClone(file);
  invalid.reports[1].id = invalid.reports[0].id;
  const batchId = "batch_transaction_rollback";
  assert.throws(() => insertScoreBatch(database, invalid, batchId, "rollback-hash"));
  assert.equal(readBatch(database, batchId), null);
  database.close();
});

test("coverage validation rejects unknown public identities", () => {
  const invalid = structuredClone(file);
  const report = invalid.reports.find((candidate) => candidate.catalogId);
  assert.ok(report);
  report.catalogId = "place_unknown";
  assert.throws(() => validateReportCoverage(invalid), /Unknown catalog ID/);
});
