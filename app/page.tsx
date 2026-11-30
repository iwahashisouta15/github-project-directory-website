const repos = [
  { name: "next.js", description: "The React framework for the web", stars: 132000, language: "JavaScript", category: "web", owner: "vercel", starsGained30d: 1240, url: "https://github.com/vercel/next.js" },
  { name: "ollama", description: "Run large language models locally", stars: 145000, language: "Go", category: "ai-tools", owner: "ollama", starsGained30d: 3200, url: "https://github.com/ollama/ollama" },
  { name: "shadcn-ui", description: "Beautifully designed components", stars: 89000, language: "TypeScript", category: "starter-kits", owner: "shadcn-ui", starsGained30d: 980, url: "https://github.com/shadcn-ui/ui" },
  { name: "prisma", description: "Next-generation ORM for Node.js", stars: 43000, language: "TypeScript", category: "libraries", owner: "prisma", starsGained30d: 410, url: "https://github.com/prisma/prisma" },
  { name: "rustdesk", description: "Remote desktop software", stars: 97000, language: "Rust", category: "dev-tools", owner: "rustdesk", starsGained30d: 760, url: "https://github.com/rustdesk/rustdesk" },
  { name: "gpt4all", description: "Run LLMs privately on everyday computers", stars: 74000, language: "Python", category: "ai-tools", owner: "nomic-ai", starsGained30d: 520, url: "https://github.com/nomic-ai/gpt4all" }
];

export default function Home() {
  const trending = [...repos].sort((a, b) => b.starsGained30d - a.starsGained30d).slice(0, 3);
  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <strong>GitHub Directory</strong>
        <div className="flex gap-4 text-sm text-neutral-300"><a href="#trending">Trending</a><a href="#browse">Browse</a></div>
      </nav>
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-20 text-center">
        <p className="mb-4 text-sm font-medium text-emerald-400">Discover open source</p>
        <h1 className="mx-auto max-w-3xl text-5xl font-bold tracking-tight">Find your next favorite GitHub project</h1>
        <p className="mx-auto mt-5 max-w-xl text-neutral-400">Browse curated repositories across AI, developer tools, libraries, games, security, and more.</p>
      </section>
      <section id="trending" className="mx-auto max-w-6xl px-6 py-10">
        <h2 className="mb-5 text-2xl font-semibold">Trending this week</h2>
        <div className="grid gap-4 md:grid-cols-3">{trending.map((repo) => <RepoCard key={repo.name} repo={repo} />)}</div>
      </section>
      <section id="browse" className="mx-auto max-w-6xl px-6 py-10">
        <h2 className="mb-5 text-2xl font-semibold">Explore repositories</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{repos.map((repo) => <RepoCard key={repo.name} repo={repo} />)}</div>
      </section>
    </main>
  );
}

function RepoCard({ repo }: { repo: (typeof repos)[number] }) {
  return (
    <article className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 transition hover:border-neutral-600">
      <div className="mb-3 flex items-start justify-between gap-3"><div><p className="text-xs text-neutral-500">{repo.owner}</p><h3 className="text-lg font-semibold">{repo.name}</h3></div><span className="rounded-full bg-neutral-800 px-2 py-1 text-xs">★ {repo.stars.toLocaleString()}</span></div>
      <p className="min-h-12 text-sm text-neutral-400">{repo.description}</p>
      <div className="mt-4 flex items-center justify-between text-xs text-neutral-400"><span>{repo.language}</span><span>+{repo.starsGained30d.toLocaleString()} / 30d</span></div>
      <a href={repo.url} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm text-emerald-400">View repository →</a>
    </article>
  );
}
