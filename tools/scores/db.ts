import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import Database from "better-sqlite3";
import type { AnalysisReport, AnalysisReportFile } from "../../lib/demeter/domain/score-reports";

export const OPERATOR_DATABASE_PATH = resolve(process.env.DEMETER_OPERATOR_DB || ".demeter/operator.sqlite");

export type OperatorDatabase = Database.Database;

export function openOperatorDatabase(databasePath = OPERATOR_DATABASE_PATH): OperatorDatabase {
  mkdirSync(dirname(databasePath), { recursive: true });
  const database = new Database(databasePath);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  migrateOperatorDatabase(database);
  return database;
}

/**
 * SQLite migration runs before any operator read/write. Public Next routes do
 * not import this module, so request traffic can never mutate local schemas.
 */
export function migrateOperatorDatabase(database: OperatorDatabase): void {
  const version = Number(database.pragma("user_version", { simple: true }));
  if (version > 1) throw new Error(`Unsupported operator database version: ${version}`);
  database.exec(`
    CREATE TABLE IF NOT EXISTS score_batches (
      id TEXT PRIMARY KEY NOT NULL,
      schema_version INTEGER NOT NULL,
      contract_version TEXT NOT NULL,
      generated_at TEXT NOT NULL,
      source_hash TEXT NOT NULL UNIQUE,
      generator_label TEXT NOT NULL,
      imported_at INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('imported', 'validated', 'promoted', 'rejected'))
    );
    CREATE TABLE IF NOT EXISTS score_reports (
      batch_id TEXT NOT NULL REFERENCES score_batches(id) ON DELETE CASCADE,
      report_id TEXT NOT NULL,
      source_id TEXT,
      catalog_id TEXT,
      database_record INTEGER NOT NULL CHECK (database_record IN (0, 1)),
      city TEXT NOT NULL,
      name TEXT NOT NULL,
      score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
      ai_score INTEGER NOT NULL CHECK (ai_score BETWEEN 0 AND 100),
      confidence INTEGER NOT NULL CHECK (confidence BETWEEN 0 AND 100),
      audience TEXT NOT NULL,
      summary TEXT NOT NULL,
      signals_json TEXT NOT NULL,
      good_signs_json TEXT NOT NULL,
      watch_outs_json TEXT NOT NULL,
      evidence_level TEXT NOT NULL,
      website_status TEXT NOT NULL,
      website TEXT,
      PRIMARY KEY (batch_id, report_id)
    );
    CREATE INDEX IF NOT EXISTS score_reports_batch_catalog_idx ON score_reports(batch_id, catalog_id);
    CREATE TABLE IF NOT EXISTS promotions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      batch_id TEXT NOT NULL REFERENCES score_batches(id),
      release_hash TEXT NOT NULL,
      promoted_at INTEGER NOT NULL,
      previous_release_hash TEXT
    );
  `);
  if (version === 0) database.pragma("user_version = 1");
}

export function insertScoreBatch(database: OperatorDatabase, file: AnalysisReportFile, batchId: string, sourceHash: string): void {
  const insertBatch = database.prepare(`
    INSERT INTO score_batches (id, schema_version, contract_version, generated_at, source_hash, generator_label, imported_at, status)
    VALUES (@id, @schemaVersion, @contractVersion, @generatedAt, @sourceHash, @generatorLabel, @importedAt, 'imported')
  `);
  const insertReport = database.prepare(`
    INSERT INTO score_reports (
      batch_id, report_id, source_id, catalog_id, database_record, city, name, score,
      ai_score, confidence, audience, summary, signals_json, good_signs_json,
      watch_outs_json, evidence_level, website_status, website
    ) VALUES (
      @batchId, @id, @sourceId, @catalogId, @databaseRecord, @city, @name, @score,
      @aiScore, @confidence, @audience, @summary, @signals, @goodSigns,
      @watchOuts, @evidenceLevel, @websiteStatus, @website
    )
  `);
  const insertTransaction = database.transaction(() => {
    insertBatch.run({
      id: batchId,
      schemaVersion: file.schemaVersion,
      contractVersion: file.scoreContractVersion,
      generatedAt: file.generatedAt,
      sourceHash,
      generatorLabel: file.provenance.generatorLabel,
      importedAt: Date.now(),
    });
    for (const report of file.reports) insertReport.run(serializeReport(batchId, report));
  });
  insertTransaction();
}

function serializeReport(batchId: string, report: AnalysisReport) {
  return {
    batchId,
    id: report.id,
    sourceId: report.sourceId,
    catalogId: report.catalogId,
    databaseRecord: report.databaseRecord ? 1 : 0,
    city: report.city,
    name: report.name,
    score: report.score,
    aiScore: report.aiScore,
    confidence: report.confidence,
    audience: report.audience,
    summary: report.summary,
    signals: JSON.stringify(report.signals),
    goodSigns: JSON.stringify(report.goodSigns),
    watchOuts: JSON.stringify(report.watchOuts),
    evidenceLevel: report.evidenceLevel,
    websiteStatus: report.websiteStatus,
    website: report.website,
  };
}

export function readBatch(database: OperatorDatabase, batchId: string): { batch: Record<string, unknown>; reports: AnalysisReport[] } | null {
  const batch = database.prepare("SELECT * FROM score_batches WHERE id = ? LIMIT 1").get(batchId) as Record<string, unknown> | undefined;
  if (!batch) return null;
  const rows = database.prepare("SELECT * FROM score_reports WHERE batch_id = ? ORDER BY report_id").all(batchId) as Array<Record<string, unknown>>;
  const reports = rows.map((row) => ({
    id: String(row.report_id),
    sourceId: row.source_id == null ? null : String(row.source_id),
    catalogId: row.catalog_id == null ? null : String(row.catalog_id),
    databaseRecord: Number(row.database_record) === 1,
    city: String(row.city),
    name: String(row.name),
    score: Number(row.score),
    aiScore: Number(row.ai_score),
    confidence: Number(row.confidence),
    audience: String(row.audience),
    summary: String(row.summary),
    signals: parseStoredJson(row.signals_json, `signals for ${String(row.report_id)}`),
    goodSigns: parseStoredJson(row.good_signs_json, `good signs for ${String(row.report_id)}`),
    watchOuts: parseStoredJson(row.watch_outs_json, `watch-outs for ${String(row.report_id)}`),
    evidenceLevel: String(row.evidence_level),
    websiteStatus: String(row.website_status),
    website: row.website == null ? null : String(row.website),
  })) as AnalysisReport[];
  return { batch, reports };
}

function parseStoredJson(value: unknown, label: string): unknown {
  try {
    return JSON.parse(String(value)) as unknown;
  } catch {
    throw new Error(`Operator database contains invalid ${label}.`);
  }
}

export function recordPromotion(database: OperatorDatabase, batchId: string, releaseHash: string, previousReleaseHash: string | null): void {
  database.prepare("UPDATE score_batches SET status = 'promoted' WHERE id = ?").run(batchId);
  database.prepare("INSERT INTO promotions (batch_id, release_hash, promoted_at, previous_release_hash) VALUES (?, ?, ?, ?)")
    .run(batchId, releaseHash, Date.now(), previousReleaseHash);
}

export function listReports(database: OperatorDatabase, batchId?: string): AnalysisReport[] {
  const selectedBatch = batchId || (database.prepare("SELECT id FROM score_batches ORDER BY imported_at DESC LIMIT 1").get() as { id?: string } | undefined)?.id;
  if (!selectedBatch) return [];
  return readBatch(database, selectedBatch)?.reports ?? [];
}
