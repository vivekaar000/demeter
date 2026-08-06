# Contributing

Keep public design and route behavior stable unless change explicitly targets product UX. Do not add runtime AI calls, live crawlers, provider credentials, D1/Cloudflare adapters, or request-time schema mutations.

For score data, use the operator workflow documented in the README. Never edit release JSON by hand. Add or update characterization tests whenever report consolidation or public DTO behavior changes.

Run before opening a change:

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run scores:validate-release
npm run build
```
