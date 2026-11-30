export const CATEGORIES = ["apps","ai-tools","starter-kits","dev-tools","libraries","games","data","security","web3","other"] as const;
export const PAGE_SIZE = 30;
const DAY = 864e5;
const WINDOW: Record<string, number> = { today: 1, week: 7, month: 30, year: 365 };

type SP = Record<string, string | string[] | undefined>;
const all = (v: SP[string]) => (Array.isArray(v) ? v : v ? [v] : []);
const num = (v: SP[string]) => { const n = Number(all(v)[0]); return Number.isFinite(n) && n > 0 ? n : 0; };

export function parseFilters(sp: SP) {
  const where: any = {};
  const cats = all(sp.cat).filter((c) => (CATEGORIES as readonly string[]).includes(c));
  const langs = all(sp.lang), lics = all(sp.license);
  if (cats.length) where.category = { in: cats };
  if (langs.length) where.language = { in: langs };
  if (lics.length) where.license = { in: lics };
  if (num(sp.stars)) where.stars = { gte: num(sp.stars) };
  if (num(sp.forks)) where.forks = { gte: num(sp.forks) };
  if (num(sp.issues)) where.openIssues = { gte: num(sp.issues) };
  const days = WINDOW[all(sp.updated)[0] ?? ""];
  if (days) where.updatedAt = { gte: new Date(Date.now() - days * DAY) };
  if (all(sp.trending)[0] === "1") where.starsGained30d = { gt: 0 };
  const sort = all(sp.sort)[0];
  const orderBy: any = sort === "stars_asc" ? { stars: "asc" } : sort === "stars_desc" ? { stars: "desc" } : sort === "forks_asc" ? { forks: "asc" } : sort === "forks_desc" ? { forks: "desc" } : sort === "issues" ? { openIssues: "desc" } : sort === "updated" ? { updatedAt: "desc" } : { stars: "desc" };
  const page = Math.max(1, num(sp.page) || 1);
  return { where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE };
}

if (process.argv[1]?.endsWith("filters.ts")) {
  const r = parseFilters({ cat: ["ai-tools", "x"], stars: "500", updated: "week", sort: "forks_desc", page: "3" });
  console.assert(JSON.stringify(r.where.category) === '{"in":["ai-tools"]}', "kategori invalid harus dibuang");
  console.assert(r.where.stars.gte === 500 && r.skip === 60 && r.orderBy.forks === "desc", "parse gagal");
  console.log("ok");
}
