# Security policy

## Runtime model

Demeter production is read-only. Vercel serves Next.js pages and APIs from one validated release artifact. No production route accepts score imports, runs a model, crawls a website, writes a database, or trusts identity headers.

Local score tooling binds its review server to `127.0.0.1` and stores state in ignored `.demeter/operator.sqlite`. Import and promotion commands validate input before transactional or atomic writes.

## Reporting

Do not publish credentials, private catalog exports, raw website captures, prompts, or operator database files. Report suspected vulnerabilities privately to the project owner with reproduction steps and affected commit.

Before release, run:

```bash
npm audit --omit=dev
npm audit
npm run verify
```

Both audit commands must report zero vulnerabilities for release.
