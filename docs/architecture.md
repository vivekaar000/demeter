# Demeter architecture

## Public data flow

The public app is a read-only release consumer:

1. `data/releases/nashville.json` is validated at module load with the release schema.
2. `lib/demeter/release-catalog.ts` builds immutable maps by city, ID, and slug once per server process.
3. `lib/demeter/public-catalog.ts` applies published-city coverage and deterministic alphabetical ordering.
4. Next.js pages and read-only APIs request snapshots from that module.
5. `lib/demeter/public-view.ts` projects internal records into directory, map, and detail DTOs.

No public request can reach SQLite, a model, a crawler, a provider, or a write operation.

## Operator data flow

1. An external/precomputed report file enters `npm run scores:import`.
2. Zod validates field types, bounds, URLs, report versions, unique IDs, and coverage against the canonical public catalog.
3. A transaction writes one batch and all reports into `.demeter/operator.sqlite`.
4. `scores:validate` rechecks stored rows before promotion.
5. `scores:promote` consolidates duplicate source rows, validates the complete release, writes a temporary file, verifies it, and atomically renames it into `data/releases/nashville.json`.
6. The promotion hash and previous release hash are recorded in SQLite for local auditability.

## Trust boundaries

- External report JSON is untrusted input.
- SQLite is local operator state, never public runtime state.
- Release JSON is the only production data authority.
- Public serializers are allowlists, not object spreads from operator records.
