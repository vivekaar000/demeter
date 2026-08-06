# Congressional App Challenge data-flow explanation

Visitors use the home page, map, directory, and restaurant detail route. The page asks the release loader for a city snapshot. The loader reads the validated Nashville release and builds in-memory ID and slug indexes. The page projects each restaurant through a public serializer, so internal report provenance never reaches the browser.

Score preparation is intentionally separate from visitor traffic. A precomputed report batch is validated, imported into local SQLite, reviewed, and promoted atomically. This separation makes the deployed app deterministic: every visitor sees the same release until a new batch passes validation and is promoted.

The most important algorithm is deterministic duplicate consolidation in `lib/demeter/domain/score-reports.ts`. It combines duplicate source rows with confidence-weighted values, chooses representative evidence with stable priority rules, and keeps output reproducible across builds.
