# Demeter scoring methodology

Demeter estimates neighborhood fit: whether a restaurant appears oriented toward repeat, everyday local life or a more visitor-driven occasion. It does not rate food quality, hospitality, safety, or personal worth.

Scores are prepared in advance. Each report stores a 0–100 score, confidence, audience band, summary, six normalized signals, good signs, watch-outs, evidence level, and website availability. A missing website lowers available evidence but never removes a restaurant from the catalog.

When multiple source rows map to one public restaurant, promotion applies the same deterministic rule used for the current catalog:

- Weight each numeric value by `max(1, confidence)`.
- Prefer reports with used website evidence, then unavailable evidence, then unlisted evidence when selecting representative context.
- Break ties by stable report ID.
- Keep up to two distinct good signs and two distinct watch-outs.
- Derive audience band from consolidated local factor: 70+ local, 40–69 mixed, below 40 visitor.

The public release stores final user-facing report fields. Generator labels, batch IDs, raw inputs, prompts, and operator metadata stay outside browser DTOs.
