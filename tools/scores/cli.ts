import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, unlinkSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { startReviewServer } from "./review-server";
import { insertScoreBatch, openOperatorDatabase, readBatch, recordPromotion } from "./db";
import { batchIdForHash, buildReleaseFile, parseAnalysisReportFile, readAnalysisReportFile, readReleaseFile, sourceHash, validateReportCoverage, PUBLIC_CATALOG_COUNT } from "./pipeline";

const RELEASE_PATH = resolve("data/releases/nashville.json");

function usage(): never {
  throw new Error("Usage: scores <init|import|validate|review|promote|validate-release> [path-or-batch-id]");
}

function requireArgument(value: string | undefined, label: string): string {
  if (!value?.trim()) throw new Error(`${label} is required.`);
  return value;
}

function importReports(path: string): void {
  const { file, raw } = readAnalysisReportFile(resolve(path));
  const hash = sourceHash(raw);
  const batchId = batchIdForHash(hash);
  const database = openOperatorDatabase();
  try {
    if (database.prepare("SELECT 1 FROM score_batches WHERE id = ? OR source_hash = ? LIMIT 1").get(batchId, hash)) {
      throw new Error(`Batch already imported: ${batchId}`);
    }
    insertScoreBatch(database, file, batchId, hash);
    console.log(JSON.stringify({ batchId, reports: file.reports.length, publicRestaurants: file.applicationCompleted }));
  } finally {
    database.close();
  }
}

function validateBatch(batchId: string): void {
  const database = openOperatorDatabase();
  try {
    const stored = readBatch(database, batchId);
    if (!stored) throw new Error(`Unknown batch: ${batchId}`);
    const file = parseAnalysisReportFile({
      schemaVersion: Number(stored.batch.schema_version),
      scoreContractVersion: String(stored.batch.contract_version),
      generatedAt: String(stored.batch.generated_at),
      sourceGeneratedAt: null,
      sourceTotal: stored.reports.filter((report) => report.databaseRecord).length,
      inputTotal: stored.reports.length,
      applicationTotal: PUBLIC_CATALOG_COUNT,
      completed: stored.reports.length,
      databaseCompleted: stored.reports.filter((report) => report.databaseRecord).length,
      applicationCompleted: new Set(stored.reports.flatMap((report) => report.catalogId ? [report.catalogId] : [])).size,
      provenance: { generatorLabel: String(stored.batch.generator_label), websiteEvidence: {} },
      reports: stored.reports,
    });
    validateReportCoverage(file);
    database.prepare("UPDATE score_batches SET status = 'validated' WHERE id = ?").run(batchId);
    console.log(JSON.stringify({ batchId, valid: true, reports: file.reports.length, publicRestaurants: file.applicationCompleted }));
  } finally {
    database.close();
  }
}

function promoteBatch(batchId: string): void {
  const database = openOperatorDatabase();
  try {
    const stored = readBatch(database, batchId);
    if (!stored) throw new Error(`Unknown batch: ${batchId}`);
    if (stored.batch.status !== "validated" && stored.batch.status !== "promoted") {
      throw new Error(`Batch must pass validation before promotion: ${batchId}`);
    }
    const release = buildReleaseFile(stored.reports, String(stored.batch.generated_at));
    const releaseJson = JSON.stringify(release, null, 2) + "\n";
    const releaseHash = createHash("sha256").update(releaseJson).digest("hex");
    const previousReleaseHash = existsSync(RELEASE_PATH)
      ? createHash("sha256").update(readFileSync(RELEASE_PATH)).digest("hex")
      : null;
    mkdirSync(dirname(RELEASE_PATH), { recursive: true });
    const temporaryPath = `${RELEASE_PATH}.${process.pid}.tmp`;
    let promoted = false;
    try {
      writeFileSync(temporaryPath, releaseJson, { encoding: "utf8", mode: 0o600 });
      readReleaseFile(temporaryPath);
      renameSync(temporaryPath, RELEASE_PATH);
      promoted = true;
      recordPromotion(database, batchId, releaseHash, previousReleaseHash);
      console.log(JSON.stringify({ batchId, releaseHash, restaurants: release.restaurants.length }));
    } finally {
      if (!promoted && existsSync(temporaryPath)) unlinkSync(temporaryPath);
    }
  } finally {
    database.close();
  }
}

function validateRelease(): void {
  const release = readReleaseFile(RELEASE_PATH);
  console.log(JSON.stringify({ valid: true, restaurants: release.restaurants.length, generatedAt: release.generatedAt }));
}

async function main(): Promise<void> {
  const [, , command, argument] = process.argv;
  if (!command) usage();
  if (command === "init") {
    const database = openOperatorDatabase();
    database.close();
    console.log(JSON.stringify({ initialized: true }));
    return;
  }
  if (command === "import") {
    importReports(requireArgument(argument, "Report file path"));
    return;
  }
  if (command === "validate") {
    validateBatch(requireArgument(argument, "Batch ID"));
    return;
  }
  if (command === "promote") {
    promoteBatch(requireArgument(argument, "Batch ID"));
    return;
  }
  if (command === "validate-release") {
    validateRelease();
    return;
  }
  if (command === "review") {
    const database = openOperatorDatabase();
    await startReviewServer(database);
    return;
  }
  usage();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Score command failed.");
  process.exitCode = 1;
});
