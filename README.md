# Demeter

Demeter is an AI-scored Nashville restaurant field guide. It helps diners compare how strongly each place appears to fit repeat, everyday local life. The Demeter Score measures audience fit, not food quality.

## Catalog

- 1,500 source restaurant records retained in the analysis batch.
- 1,501 precomputed score reports retained for provenance and operator review.
- 1,473 public restaurant pages after deterministic duplicate consolidation and geographic validation.
- Scores and analysis reports are prepared before publication. Visitors never trigger model calls, crawling, provider requests, or database writes.

Public runtime data lives in `data/releases/nashville.json`. Full sanitized reports live in `data/demeter-analysis-reports.json`. Browser responses are projected through `lib/demeter/public-view.ts` and never expose operator metadata.

## Local development

Requirements: Node.js 24 and npm.

```bash
npm install
npm run dev
```

Quality gates:

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run scores:validate-release
npm run build
```

`npm run verify` runs all gates together.

## Precomputed score workflow

AI analysis happens outside the deployed application. Operators import a validated report batch, inspect it locally, then promote one immutable release artifact.

```bash
npm run scores:init
npm run scores:import -- data/demeter-analysis-reports.json
npm run scores:validate -- batch_<sha256-prefix>
npm run scores:review
npm run scores:promote -- batch_<sha256-prefix>
```

Local operator state is stored in ignored `.demeter/operator.sqlite`. SQLite imports are transactional. Files over 25 MB, malformed reports, duplicate IDs, unknown catalog IDs, incomplete coverage, unsafe URLs, and out-of-range values are rejected before any write.

## Architecture

```text
Precomputed report JSON
  -> Zod schema and coverage validation
  -> local SQLite batch
  -> deterministic duplicate consolidation
  -> atomic release promotion
  -> data/releases/nashville.json
  -> Next.js pages and read-only APIs
```

- `lib/demeter/domain/score-reports.ts` owns versioned schemas and consolidation rules.
- `lib/demeter/release-catalog.ts` loads one validated, immutable public snapshot.
- `lib/demeter/public-catalog.ts` applies published-city coverage and stable ordering.
- `lib/demeter/public-view.ts` defines explicit browser-safe DTOs.
- `tools/scores/` owns SQLite migrations, import, validation, review, and promotion.
- `app/components/GlobalMap.tsx` provides the searchable, filterable map and paged results.

Vercel/Next.js is the only production runtime. No public code imports SQLite, model clients, crawlers, provider adapters, D1, Drizzle, Cloudflare, or experimental starter code.

## Security and privacy

- Production routes are read-only and use explicit response allowlists.
- Browser responses contain no prompts, model names, raw evidence, batch IDs, filesystem paths, credentials, or database metadata.
- Security headers include CSP, Permissions-Policy, Referrer-Policy, `X-Frame-Options`, and MIME-sniffing protection.
- No secret values belong in `.env.example`, client bundles, Git history, or logs. See `SECURITY.md` for reporting guidance.

## Accessibility and design guarantees

- Existing Demeter visual language and public interaction flows remain unchanged.
- Every meaningful control has a label, keyboard path, visible focus state, and text equivalent for score color.
- Reduced-motion preferences are respected.
- Restaurant pages explain that Demeter Score is an audience-fit estimate, not a food-quality review.
