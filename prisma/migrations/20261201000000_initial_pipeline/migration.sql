CREATE TABLE "repositories" (
  "id" TEXT NOT NULL,
  "github_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "owner" TEXT NOT NULL,
  "description" TEXT,
  "html_url" TEXT NOT NULL,
  "language" TEXT,
  "license" TEXT,
  "category" TEXT NOT NULL DEFAULT 'other',
  "topics" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "stars" INTEGER NOT NULL DEFAULT 0,
  "forks" INTEGER NOT NULL DEFAULT 0,
  "open_issues" INTEGER NOT NULL DEFAULT 0,
  "stars_gained_30d" INTEGER NOT NULL DEFAULT 0,
  "stars_gained_7d" INTEGER NOT NULL DEFAULT 0,
  "pushed_at" TIMESTAMP(3) NOT NULL,
  "github_updated_at" TIMESTAMP(3) NOT NULL,
  "last_synced_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "repositories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "repositories_github_id_key" ON "repositories"("github_id");
CREATE INDEX "repositories_category_stars_idx" ON "repositories"("category", "stars");
CREATE INDEX "repositories_language_idx" ON "repositories"("language");
CREATE INDEX "repositories_stars_gained_7d_idx" ON "repositories"("stars_gained_7d");
CREATE INDEX "repositories_pushed_at_idx" ON "repositories"("pushed_at");

CREATE TABLE "repo_snapshots" (
  "id" TEXT NOT NULL,
  "repository_id" TEXT NOT NULL,
  "stars" INTEGER NOT NULL,
  "forks" INTEGER NOT NULL,
  "captured_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "repo_snapshots_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "repo_snapshots_repository_id_fkey" FOREIGN KEY ("repository_id") REFERENCES "repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "repo_snapshots_repository_id_captured_at_idx" ON "repo_snapshots"("repository_id", "captured_at");

CREATE TABLE "sync_state" (
  "key" TEXT NOT NULL,
  "last_successful_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "sync_state_pkey" PRIMARY KEY ("key")
);
CREATE TABLE "github_request_cache" (
  "url" TEXT NOT NULL,
  "etag" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  CONSTRAINT "github_request_cache_pkey" PRIMARY KEY ("url")
);

CREATE TABLE "users" (
  "id" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "provider_id" TEXT NOT NULL,
  "name" TEXT,
  "email" TEXT,
  "avatar" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "users_provider_provider_id_key" ON "users"("provider", "provider_id");
CREATE INDEX "users_email_idx" ON "users"("email");
