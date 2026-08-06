# Congressional App Challenge demo guide

## Three-minute walkthrough

1. Show the home page and explain that every score was prepared before visitors arrived.
2. Open the map, select a restaurant, and show that the page reads one stable release.
3. Point to `lib/demeter/domain/score-reports.ts` and explain deterministic consolidation.
4. Mention that report import and promotion happen locally, while the deployed Vercel app remains read-only.

## Four-sentence code script

“Each source report maps to a stable public restaurant ID. When duplicates exist, Demeter weights scores and six signals by confidence so stronger evidence has more influence. It chooses representative context with deterministic website and ID tie-breakers, then derives one audience band from the consolidated local factor. Because this function is pure and tested against the published catalog, rebuilding the release produces the same public result every time.”

## Curveball question

**Why not run the AI model inside every visitor request?**

“Visitor-time inference would make the product slow, nondeterministic, and expensive, and it could expose provider credentials or raw evidence. I prepare reports in a controlled batch, validate exact identity and coverage, review them locally, and publish one immutable artifact. The public app then stays fast and reproducible while the report contract still preserves confidence, signals, good signs, and watch-outs.”
