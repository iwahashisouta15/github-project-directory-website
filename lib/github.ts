import { prisma } from "@/lib/prisma";

const API = "https://api.github.com";
const MAX_ATTEMPTS = 4;
type CachedRequest = { etag: string; payload: unknown };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function githubRequest<T>(url: string, init: RequestInit = {}): Promise<T> {
  const cached: CachedRequest | null = init.method && init.method !== "GET"
    ? null
    : await prisma.githubRequestCache.findUnique({ where: { url } });

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/vnd.github+json");
    headers.set("X-GitHub-Api-Version", "2022-11-28");
    headers.set("User-Agent", "github-project-directory-website");
    if (process.env.GITHUB_TOKEN) headers.set("Authorization", `Bearer ${process.env.GITHUB_TOKEN}`);
    if (cached?.etag && (!init.method || init.method === "GET")) headers.set("If-None-Match", cached.etag);

    const response = await fetch(url, { ...init, headers, cache: "no-store" });
    const remaining = response.headers.get("x-ratelimit-remaining") ?? "unknown";
    console.info(`[GitHub API] ${response.status}; remaining=${remaining}; ${new URL(url).pathname}`);

    if (response.status === 304 && cached) return cached.payload as T;
    if (response.ok) {
      const payload = await response.json() as T;
      const etag = response.headers.get("etag");
      if (etag && (!init.method || init.method === "GET")) {
        await prisma.githubRequestCache.upsert({
          where: { url },
          create: { url, etag, payload: payload as PrismaJson },
          update: { etag, payload: payload as PrismaJson },
        });
      }
      return payload;
    }

    const rateLimited = response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0";
    const retryable = response.status === 429 || response.status >= 500 || rateLimited;
    if (retryable && attempt < MAX_ATTEMPTS - 1) {
      const resetAt = Number(response.headers.get("x-ratelimit-reset")) * 1000;
      const retryAfter = Number(response.headers.get("retry-after")) * 1000;
      const waitMs = retryAfter > 0 ? retryAfter : rateLimited && resetAt > Date.now() ? resetAt - Date.now() : 500 * 2 ** attempt + Math.random() * 250;
      await sleep(Math.min(waitMs, 120_000));
      continue;
    }
    throw new Error(`GitHub API ${response.status}: ${(await response.text()).slice(0, 500)}`);
  }
  throw new Error("GitHub API request failed after retries");
}

type PrismaJson = Parameters<typeof prisma.githubRequestCache.create>[0]["data"]["payload"];

export type GitHubRepository = {
  id: number;
  name: string;
  owner: { login: string };
  description: string | null;
  html_url: string;
  language: string | null;
  license: { spdx_id: string | null } | null;
  topics: string[];
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  pushed_at: string;
  updated_at: string;
};
type SearchResponse = { items: GitHubRepository[]; total_count: number; incomplete_results: boolean };

export async function searchRepositories(query: string, page: number): Promise<SearchResponse> {
  const url = new URL(`${API}/search/repositories`);
  url.searchParams.set("q", query);
  url.searchParams.set("sort", "updated");
  url.searchParams.set("order", "desc");
  url.searchParams.set("per_page", "100");
  url.searchParams.set("page", String(page));
  return githubRequest<SearchResponse>(url.toString());
}

export async function fetchRepository(owner: string, name: string): Promise<GitHubRepository> {
  return githubRequest<GitHubRepository>(`${API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`);
}

export async function githubGraphQL<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is required for GitHub GraphQL");
  const result = await githubRequest<{ data?: T; errors?: Array<{ message: string }> }>(`${API}/graphql`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (result.errors?.length) throw new Error(`GitHub GraphQL: ${result.errors.map((error) => error.message).join("; ")}`);
  if (!result.data) throw new Error("GitHub GraphQL response did not contain data");
  return result.data;
}
