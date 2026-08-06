# Demeter logic architecture

## Core logic

| Responsibility | Current location |
| --- | --- |
| Versioned report and release schemas | `lib/demeter/domain/score-reports.ts` |
| Deterministic duplicate consolidation | `lib/demeter/domain/score-reports.ts` |
| Immutable public snapshot and ID/slug indexes | `lib/demeter/release-catalog.ts` |
| Public city filtering and lookup | `lib/demeter/public-catalog.ts` |
| Browser-safe DTOs and score labels | `lib/demeter/public-view.ts` |
| Local SQLite import/review/promotion | `tools/scores/` |

## Data flow

```text
Precomputed AI reports
  -> Zod schema validation
  -> coverage and identity checks
  -> SQLite score batch
  -> confidence-weighted duplicate consolidation
  -> atomic release JSON
  -> Next.js read-only pages and APIs
```

The browser never runs analysis. This separation makes every build deterministic and prevents request-time providers, model calls, database writes, and score drift.

## Hero algorithm

`consolidateReports()` groups source reports by public catalog ID. It weights each numeric signal by confidence, selects representative context by website-availability priority and stable report ID, removes review-only themes, and derives one audience band from the final local factor. Characterization tests protect this output across future report imports.
