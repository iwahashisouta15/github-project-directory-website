import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const CATEGORIES = ["apps", "ai-tools", "starter-kits", "dev-tools", "libraries", "games", "data", "security", "web3", "other"] as const;
export const PAGE_SIZE = 30;

const RULES: Array<{ category: (typeof CATEGORIES)[number]; terms: string[] }> = [
  { category: "ai-tools", terms: ["ai", "artificial-intelligence", "machine-learning", "deep-learning", "llm", "generative-ai"] },
  { category: "starter-kits", terms: ["starter", "boilerplate", "template", "scaffold", "starter-kit"] },
  { category: "dev-tools", terms: ["cli", "developer-tools", "devtools", "build-tool", "compiler", "editor"] },
  { category: "libraries", terms: ["library", "libraries", "sdk", "framework", "package"] },
  { category: "games", terms: ["game", "games", "gaming", "game-engine"] },
  { category: "data", terms: ["database", "data-science", "analytics", "etl", "data-visualization"] },
  { category: "security", terms: ["security", "cryptography", "pentesting", "vulnerability", "infosec"] },
  { category: "web3", terms: ["web3", "blockchain", "ethereum", "cryptocurrency", "smart-contracts"] },
  { category: "apps", terms: ["app", "apps", "application", "mobile-app", "desktop-app"] },
];

export function classifyRepo(input: { topics?: string[]; language?: string | null; description?: string | null }): (typeof CATEGORIES)[number] {
  const topics = (input.topics ?? []).map((value) => value.toLowerCase().replaceAll("_", "-"));
  for (const rule of RULES) if (rule.terms.some((term) => topics.includes(term))) return rule.category;

  const text = `${topics.join(" ")} ${input.description ?? ""}`.toLowerCase().replaceAll("_", "-");
  for (const rule of RULES) if (rule.terms.some((term) => text.includes(term))) return rule.category;
  if (["TypeScript", "JavaScript", "Python", "Rust", "Go", "Java"].includes(input.language ?? "")) return "libraries";
  return "other";
}

export function parseRepoFilters(params: URLSearchParams) {
  const where: Prisma.RepositoryWhereInput = {};
  const categories = params.getAll("category").filter((value): value is (typeof CATEGORIES)[number] => CATEGORIES.includes(value as (typeof CATEGORIES)[number]));
  const languages = params.getAll("lang").slice(0, 20);
  const query = params.get("q")?.trim().slice(0, 100);
  const min = Number(params.get("stars_min"));
  const max = Number(params.get("stars_max"));
  const page = Math.max(1, Math.min(10_000, Number(params.get("page")) || 1));

  if (categories.length) where.category = { in: categories };
  if (languages.length) where.language = { in: languages };
  if (Number.isFinite(min) && min > 0) where.stars = { ...(where.stars as Prisma.IntFilter ?? {}), gte: Math.floor(min) };
  if (Number.isFinite(max) && max > 0) where.stars = { ...(where.stars as Prisma.IntFilter ?? {}), lte: Math.floor(max) };
  if (query) where.OR = [
    { name: { contains: query, mode: "insensitive" } },
    { owner: { contains: query, mode: "insensitive" } },
    { description: { contains: query, mode: "insensitive" } },
    { topics: { has: query.toLowerCase() } },
  ];

  const sort = params.get("sort");
  const orderBy: Prisma.RepositoryOrderByWithRelationInput = sort === "stars_asc" ? { stars: "asc" }
    : sort === "forks" ? { forks: "desc" } : sort === "updated" ? { pushedAt: "desc" }
    : sort === "trending" ? { starsGained7d: "desc" } : { stars: "desc" };
  return { where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, page };
}

export async function listRepositories(params: URLSearchParams) {
  const filters = parseRepoFilters(params);
  const [items, total] = await Promise.all([
    prisma.repository.findMany({ where: filters.where, orderBy: filters.orderBy, skip: filters.skip, take: filters.take }),
    prisma.repository.count({ where: filters.where }),
  ]);
  return { items, total, page: filters.page, pageSize: filters.take };
}

export function weeklyStarDelta(currentStars: number, previousStars: number | null): number {
  return previousStars === null ? 0 : Math.max(0, currentStars - previousStars);
}

if (process.argv[1]?.endsWith("catalog.ts")) {
  console.assert(classifyRepo({ topics: ["machine-learning"] }) === "ai-tools", "topic classification failed");
  console.assert(parseRepoFilters(new URLSearchParams("category=invalid&stars_min=50&page=2")).skip === 30, "filter parser failed");
  console.assert(weeklyStarDelta(120, 100) === 20 && weeklyStarDelta(90, null) === 0, "weekly delta failed");
  console.log("catalog checks passed");
}
