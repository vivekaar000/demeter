import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { auditRelease } from "../tools/scores/audit-release.ts";

test("audits current release without changing score data", () => {
  const audit = auditRelease(readFileSync("data/releases/nashville.json", "utf8"));
  assert.equal(audit.catalogCount, 1473);
  assert.deepEqual(audit.bands, { local: 1229, mixed: 193, visitor: 51 });
  assert.deepEqual(audit.evidence, { high: 88, moderate: 143, limited: 1242 });
  assert.equal(audit.missing.price, 1470);
  assert.equal(audit.missing.website, 1456);
});
