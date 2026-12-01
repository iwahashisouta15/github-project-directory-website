import { prisma } from "@/lib/prisma";
import { classifyRepo, weeklyStarDelta } from "@/lib/catalog";
import { searchRepositories, type GitHubRepository } from "@/lib/github";

const DEFAULT_TOPICS = ["ai", "developer-tools", "open-source", "web-framework", "database", "security", "game", "data-science", "cli", "libraries"];
const TOPICS = (process.env.SYNC_TOPICS ?? DEFAULT_TOPICS.join(",")).split(",").map((topic) => topic.trim()).filter(Boolean);
const PAGE_CAP = Math.max(1, Math.min(10, Number(process.env.SYNC_MAX_PAGES_PER_TOPIC) || 2));
const OVERLAP_MS = 24 * 60 * 60 * 1000;

function asDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid GitHub date: ${value}`);
  return date;
}

async function storeRepository(repo: GitHubRepository, capturedAt: Date) {
  const stars = repo.stargazers_count;
  const data = {
    name: repo.name,
    owner: repo.owner.login,
    description: repo.description,
    htmlUrl: repo.html_url,
    language: repo.language,
    license: repo.license?.spdx_id ?? null,
    category: classifyRepo({ topics: repo.topics ?? [], language: repo.language, description: repo.description }),
    topics: repo.topics ?? [],
    stars,
    forks: repo.forks_count,
    openIssues: repo.open_issues_count,
    pushedAt: asDate(repo.pushed_at),
    githubUpdatedAt: asDate(repo.updated_at),
    lastSyncedAt: capturedAt,
  };
  const saved = await prisma.repository.upsert({
    where: { githubId: String(repo.id) },
    create: { githubId: String(repo.id), ...data },
    update: data,
    select: { id: true },
  });

  const baseline = await prisma.repoSnapshot.findFirst({
    where: { repositoryId: saved.id, capturedAt: { lte: new Date(capturedAt.getTime() - 7 * OVERLAP_MS) } },
    orderBy: { capturedAt: "desc" }, select: { stars: true },
  });
  await prisma.$transaction([
    prisma.repoSnapshot.create({ data: { repositoryId: saved.id, stars, forks: repo.forks_count, capturedAt } }),
    prisma.repository.update({ where: { id: saved.id }, data: { starsGained7d: weeklyStarDelta(stars, baseline?.stars ?? null) } }),
  ]);
}

export async function syncRepositories(options: { seed?: boolean } = {}) {
  if (!process.env.GITHUB_TOKEN) throw new Error("Set GITHUB_TOKEN before syncing");
  const startedAt = Date.now();
  const capturedAt = new Date();
  let fetched = 0;
  let requests = 0;
  const maxPages = options.seed
    ? Math.max(PAGE_CAP, Math.min(10, Number(process.env.SEED_MAX_PAGES_PER_TOPIC) || 10))
    : PAGE_CAP;

  for (const topic of TOPICS) {
    const key = `topic:${topic}`;
    const state = await prisma.syncState.findUnique({ where: { key } });
    const fullSync = options.seed || !state;
    const since = state?.lastSuccessfulAt ? new Date(state.lastSuccessfulAt.getTime() - OVERLAP_MS) : null;
    const query = [`topic:${topic}`, "fork:false", ...(fullSync || !since ? [] : [`pushed:>${since.toISOString().slice(0, 10)}`])].join(" ");
    for (let page = 1; page <= maxPages; page++) {
      const result = await searchRepositories(query, page);
      requests++;
      for (const repo of result.items) {
        await storeRepository(repo, capturedAt);
        fetched++;
      }
      if (result.items.length < 100 || page * 100 >= Math.min(result.total_count, 1000)) break;
    }
    await prisma.syncState.upsert({
      where: { key },
      create: { key, lastSuccessfulAt: capturedAt },
      update: { lastSuccessfulAt: capturedAt },
    });
  }

  return { topics: TOPICS.length, requests, fetched, elapsedMs: Date.now() - startedAt, mode: options.seed ? "seed" : "incremental" };
}
