# Demeter Website Audit and Remediation

## Executive verdict

Current release is visually distinctive and structurally sound, but not yet trust-complete. The public score contract, evidence visibility, discovery architecture, and correction language need remediation. Core work has begun on an isolated branch.

## Scope

- Live URL: https://dmeter.vercel.app
- Repository path: `/Users/aaravvivek/dev/praxisloci-demeter-field-guide`
- Worktree path: `/Users/aaravvivek/dev/praxisloci-demeter-trust-discovery`
- Branch: `fix/demeter-trust-discovery`
- Baseline commit: `cb41fb7b`
- Audit date: 2026-08-22
- Capture tool: pending visual capture approval; in-app browser fallback available.

## Design read and preservation rules

Reading this as a trust-first Nashville restaurant guide for diners making a quick choice. It uses Demeter's sun-warmed editorial cartography. Preserve route slugs, labels, logo, pixel art, sharp corners, typography, paper palette, one-sun rule, accessibility affordances, and read-only runtime.

## User journey

Screenshots are pending production capture. Planned states are home, directory base, filtered directory, restaurant detail, map desktop, mobile directory, map list/map, report, dark mode, and 320px directory.

## Strengths to preserve

Distinct identity; skip link and landmarks; keyboard map-list equivalent; responsive fit at 320/390px; reduced-motion/transparency/high-contrast/forced-color support; deterministic scoring; stable routes; light/dark modes; no visitor-time model calls.

## Prioritized findings

### TRUST-01 Conflicting score boundaries

- Priority: P0
- Status: In progress
- Evidence: `lib/demeter/public-view.ts`; directory legend; detail heading; map filters.
- User impact: Visitors cannot compare scores consistently across surfaces.
- Root cause: Four-tier presentation functions coexisted with the canonical three-band contract.
- Required change: Use only three bands at 70 and 40; derive all labels from exported definitions.
- Files: `lib/demeter/public-view.ts`, `app/components/CityDirectory.tsx`, `app/components/GlobalMap.tsx`, `app/city/[citySlug]/[restaurantSlug]/page.tsx`.
- Acceptance: No four-tier public API remains; boundary tests pass.
- Verification: `npm run test:unit`.

### TRUST-02 Limited evidence is undercommunicated

- Priority: P0
- Status: In progress
- Evidence: Release audit reports 1,242 of 1,473 restaurants have confidence below 50.
- User impact: Rough estimates can look stronger than warranted.
- Root cause: Confidence existed in data but was not projected into directory or map rows.
- Required change: Project and visibly label high/moderate/limited evidence beside scores.
- Files: projections and score-bearing UI listed above.
- Acceptance: Every row/detail exposes evidence level without hiding limited-evidence places.
- Verification: focused tests plus rendered review.

### TRUST-03 Score distribution calibration gate

- Priority: P0
- Status: Open
- Evidence: 1,229 local-band records; 517 share score 83.
- User impact: Distribution may overstate precision.
- Root cause: Requires human-reviewed validation before formula change.
- Required change: Keep v2 unchanged. Generate human review template separately.
- Files: future calibration workflow.
- Acceptance: No formula/scoreVersion change during UI remediation.
- Verification: `scores:validate-release`.

### TRUST-04 Product promise exceeds score meaning

- Priority: P0
- Status: In progress
- Evidence: Score copy and headings imply neighborhood/authenticity outcomes beyond audience-fit estimate.
- User impact: Misleading interpretation.
- Root cause: Marketing copy predates explicit contract language.
- Required change: State that score does not measure ownership, food quality, value, or authenticity.
- Files: copy surfaces and documentation.
- Acceptance: No claim that score proves ownership/authenticity.
- Verification: copy review.

### A11Y-01 Theme toggle announces reversed state

- Priority: P0
- Status: In progress
- Evidence: `app/components/ThemeToggle.tsx` used `aria-pressed={theme === "light"}`.
- User impact: Screen-reader users receive wrong current-state semantics.
- Root cause: Toggle described next action rather than current switch state.
- Required change: Stable `Dark mode`, `role=switch`, checked equals dark mode.
- File: `app/components/ThemeToggle.tsx`.
- Acceptance: Light off; dark on; visible label remains Dark.
- Verification: DOM/keyboard check both modes.

### UX-01 Homepage faux search field

- Priority: P1
- Status: Open
- Evidence: Primary homepage CTA resembles search input.
- User impact: Users expect input behavior.
- Root cause: Link styled as search control.
- Required change: Real GET form to `/city/nashville`.
- File: `app/components/Motion.tsx`.
- Acceptance: Enter/search works without JavaScript.

### UX-02 Full catalog client-side directory

- Priority: P1
- Status: Fixed pending visual verification
- Evidence: Directory serialized all 1,473 records.
- User impact: Heavy HTML/RSC payload and delayed interaction.
- Root cause: Client filtering architecture.
- Required change: Shared server query engine, 24-record pages, shareable query state.
- Files: `lib/demeter/discovery.ts`, city route, directory component.
- Acceptance: Initial page contains at most 24 records.

### MAP-01 Dense full-catalog map

- Priority: P1
- Status: Open
- Evidence: Map receives/renderers all restaurants.
- User impact: Payload weight and marker clutter.
- Root cause: Snapshot-first architecture.
- Required change: viewport clustering API and compact bootstrap.
- Files: planned `map-cluster.ts`, map route/component/API.
- Acceptance: At most 250 features; no full catalog payload.

### PERF-01 Directory payload size

- Priority: P1
- Status: Open
- Evidence: Production measured about 767 KB uncompressed; re-measure required.
- User impact: Slow first render/mobile transfer.
- Root cause: whole-catalog JSON-LD/RSC serialization.
- Required change: paginated server rendering and 24-item JSON-LD.
- Acceptance: HTML <=150 KB; JSON-LD <=20 KB.

### PERF-02 Map payload size

- Priority: P1
- Status: Open
- Evidence: Map about 522 KB uncompressed; re-measure required.
- User impact: slow map entry.
- Root cause: full snapshot.
- Required change: compact map bootstrap.
- Acceptance: HTML <=180 KB; RSC <=50 KB.

### PERF-03 Mutable asset caching

- Priority: P1
- Status: Open
- Evidence: Public fonts/assets return max-age 0.
- User impact: repeat visits refetch immutable brand assets.
- Root cause: manual public paths.
- Required change: next/font/local and hashed imports.

### CONTENT-01 Missing details promised as present

- Priority: P1
- Status: Open
- Evidence: 1,470 missing prices; 1,456 missing websites.
- User impact: broken expectation.
- Required change: qualify promises with "when available"; show "Price not listed".

### CONTENT-02 Error page mentions nonexistent accounts

- Priority: P1
- Status: Open
- Evidence: error copy references accounts/saved data.
- User impact: confusion.
- Required change: "No changes were made. Try again."

### SECURITY-01 Unsafe return-path validation

- Priority: P1
- Status: Open
- Evidence: `startsWith("/")` accepts protocol-relative URLs.
- User impact: open redirect risk.
- Required change: strict single-slash internal path validator with safe fallback.

### A11Y-02 New-tab links unannounced

- Priority: P2
- Status: Open
- Evidence: directions/website links use target blank without suffix.
- Required change: accessible ExternalLink component.

### SEO-01 Whole-catalog structured data

- Priority: P1
- Status: Fixed pending payload verification
- Evidence: JSON-LD serialized every restaurant.
- Required change: total count plus visible-page items only.

### FEATURE-01 Follow-on features absent

- Priority: P2
- Status: Implemented pending visual verification
- Neighborhood pages/local shortlist start after core acceptance.

## Current measurements

Fresh release audit:

- Catalog: 1,473.
- Bands: local 1,229; mixed 193; visitor 51.
- Evidence: high 88; moderate 143; limited 1,242.
- Missing price 1,470; website 1,456; none missing neighborhood/freshness.
- Most common score: 83, repeated by 517 records.
- Cross-tab limited + local: 1,083.

Production network measurements remain to be refreshed with approved browser tooling.

## Evidence limits

Automated checks do not prove WCAG compliance. Manual keyboard/screen-reader review remains required. Screenshots alone cannot establish contrast or semantic conformance.

## Implementation plan summary

Execute phases in order: trust semantics; shared discovery/pagination; clustered viewport map; task hierarchy/content/accessibility; assets/SEO/verification infrastructure. Then follow-on neighborhood and shortlist features only after acceptance. Do not deploy without explicit user approval.

## Verification log

- Worktree created from `main` at `cb41fb7b`.
- `npm ci`: pass.
- Baseline `verify`: pass, 21 tests.
- Canonical score/evidence tests added and passing.
- Discovery tests added and passing.
- Release audit script/test added and passing.
- Latest unit suite: 32 passing.
- Directory now uses URL-driven filters, sort, pagination, no-JS GET search, compact facets, and localized parity.
- Filter/search metadata is `noindex, follow`; base route remains canonical/indexable.
- Map replaced with compact bootstrap plus viewport clustering API. Local map page measured 49 KB uncompressed and contained 24 initial list records; no private fields detected.
- Detail hierarchy reordered; methodology collapsed natively; correction draft semantics corrected; return paths hardened.
- Mobile navigation focus/escape behavior fixed; root language mutation removed.
- Fonts use `next/font/local`; brand assets use hashed immutable imports. Font cache verified as immutable.
- Final verification: lint passes with one dependency warning; typecheck passes; 37/37 tests pass; release validation passes; production build passes.
- Local payload checks: directory HTML 55 KB; JSON-LD 3.2 KB; directory API 8.6 KB; map page HTML 49 KB; map API cluster response 260 bytes for city-level viewport.
- Phase 6 implemented: eligible neighborhood pages, directory links, sitemap entries; local shortlist with four-item cap and shareable comparison table.
- Final unit suite: 40/40 passing. Lint/typecheck/release validation/build pass.

## Remaining limitations

Playwright, Lighthouse, Axe automation, production screenshot capture, manual screen-reader walkthrough, and visual before/after comparison require explicit browser-tool approval. INP remains unmeasured because it is a field metric. Score calibration remains an open human-review gate.
- Lint/typecheck/release validation/build: pass after current changes.

## Remaining risks

Full production screenshot comparison, complete Phase 2 UI state work, map replacement, correction flow, return-path hardening, asset hashing, and E2E/performance suites remain open. Playwright requires explicit authorization before install/run.
