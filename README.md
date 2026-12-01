# GitHub Project Directory Website

Next.js + Prisma directory for discovering GitHub repositories. Sync is intentionally constrained to configured topic searches; it does not crawl GitHub exhaustively, and GitHub Search only exposes up to 1,000 results per query.

## Local setup

```bash
npm install
cp .env.local.example .env.local
npx prisma migrate deploy
npx prisma generate
npm run dev
```

Configure `DATABASE_URL`, `GITHUB_TOKEN`, and `CRON_SECRET` in `.env.local`. The token should have permission to read public repository metadata. Keep it server-side; never use a `NEXT_PUBLIC_` prefix.

## Initial seed and incremental sync

```bash
npm run sync -- --seed
npm run sync
```

A seed run queries configured topics, up to 10 pages (1,000 results) per topic by default. Configure `SYNC_TOPICS` and `SEED_MAX_PAGES_PER_TOPIC` to adjust the bounded ingest. Overlap between topics is expected and removed by the unique GitHub ID upsert. A seed run cannot guarantee 5,000–10,000 unique repositories: topic coverage, GitHub Search's 1,000-result cap, and rate limits determine actual yield. Start small and monitor the logged `X-RateLimit-Remaining` header.

Scheduled sync runs every six hours through Vercel Cron at `/api/cron/sync`, protected by `Authorization: Bearer $CRON_SECRET`. Incremental sync queries topic repositories pushed since the previous successful run (with a one-day overlap) and retries transient/rate-limit failures with exponential backoff. GET requests send saved ETags and reuse cached responses on `304 Not Modified`.

Weekly trending is computed from stored star snapshots at least seven days apart. Newly discovered repositories show zero growth until a historical baseline exists. Snapshots are written for repos returned by the sync, rather than making an unbounded request for every GitHub repository.

## Repository API

`GET /api/repos?q=&stars_min=&stars_max=&category=&lang=&sort=&page=` filters and paginates in Prisma. Supported sort values: `stars` (default), `stars_asc`, `trending`, `forks`, and `updated`.

## Schema changes

The checked-in initial migration creates the schema in `prisma/schema.prisma`; apply it with `npx prisma migrate deploy`. For subsequent schema edits, create a migration locally with `npx prisma migrate dev --name <description>` and commit both schema and migration.
